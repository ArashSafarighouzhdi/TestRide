import "server-only";

import https from "node:https";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

type BankIDResponse = Record<string, unknown>;

const DEFAULT_CA_PATH = "./certs/bankid-test-root-ca.pem";

const fromBase64 = (name: string) => {
  const value = process.env[name]?.replace(/\s/g, "");
  return value ? Buffer.from(value, "base64") : null;
};

const fromFile = (path: string | undefined) =>
  path ? readFile(resolve(process.cwd(), path)) : Promise.resolve(null);

export const loadBankIDCertificates = async () => {
  const [pfx, ca] = await Promise.all([
    fromBase64("BANKID_PFX_BASE64") ?? fromFile(process.env.BANKID_PFX_PATH),
    fromBase64("BANKID_CA_BASE64") ??
      fromFile(process.env.BANKID_CA_PATH || DEFAULT_CA_PATH),
  ]);

  return { pfx, ca };
};

export const bankidRequest = async <T extends BankIDResponse>(
  endpoint: "auth" | "sign" | "collect" | "cancel",
  body: Record<string, unknown>,
): Promise<T> => {
  const apiUrl = process.env.BANKID_API_URL;
  const passphrase = process.env.BANKID_PFX_PASSPHRASE;

  if (!apiUrl || !passphrase) {
    throw new Error("BankID environment variables are missing.");
  }

  const { pfx, ca } = await loadBankIDCertificates();

  if (!pfx || !ca) {
    throw new Error(
      "BankID certificates are missing. Set BANKID_PFX_BASE64 and BANKID_CA_BASE64, or BANKID_PFX_PATH.",
    );
  }

  const agent = new https.Agent({
    pfx,
    passphrase,
    ca,
    minVersion: "TLSv1.2",
    keepAlive: true,
  });

  const url = new URL(endpoint, apiUrl.endsWith("/") ? apiUrl : `${apiUrl}/`);

  const safeRequest =
    endpoint === "auth"
      ? { endUserIpPresent: Boolean(body.endUserIp) }
      : { orderRef: body.orderRef };

  console.info("[BankID request]", {
    endpoint,
    url: url.toString(),
    body: safeRequest,
  });

  return new Promise((resolveRequest, rejectRequest) => {
    const request = https.request(
      url,
      {
        method: "POST",
        agent,
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
      },
      (response) => {
        let responseData = "";

        response.setEncoding("utf8");

        response.on("data", (chunk: string) => {
          responseData += chunk;
        });

        response.on("end", () => {
          agent.destroy();

          let parsed: T;

          try {
            parsed = JSON.parse(responseData) as T;
          } catch {
            console.error("[BankID invalid response]", {
              endpoint,
              url: url.toString(),
              statusCode: response.statusCode,
              response: responseData,
            });

            rejectRequest(
              new Error(
                `BankID returned an invalid response. HTTP ${response.statusCode}`,
              ),
            );
            return;
          }

          if (
            !response.statusCode ||
            response.statusCode < 200 ||
            response.statusCode >= 300
          ) {
            console.error("[BankID HTTP error]", {
              endpoint,
              url: url.toString(),
              statusCode: response.statusCode,
              requestOrderRef: body.orderRef ?? null,
              response: parsed,
            });

            rejectRequest(
              new Error(
                `BankID request failed. HTTP ${response.statusCode}: ${responseData}`,
              ),
            );
            return;
          }

          if (endpoint === "auth" || endpoint === "sign") {
            console.info("[BankID response]", {
              endpoint,
              statusCode: response.statusCode,
              orderRef: parsed.orderRef,
              hasAutoStartToken: Boolean(parsed.autoStartToken),
              hasQrStartToken: Boolean(parsed.qrStartToken),
              hasQrStartSecret: Boolean(parsed.qrStartSecret),
            });
          } else {
            console.info("[BankID response]", {
              endpoint,
              statusCode: response.statusCode,
              orderRef: parsed.orderRef,
              status: parsed.status,
              hintCode: parsed.hintCode,
              hasCompletionData: Boolean(parsed.completionData),
            });
          }

          resolveRequest(parsed);
        });
      },
    );

    request.on("error", (error) => {
      agent.destroy();

      console.error("[BankID connection error]", {
        endpoint,
        url: url.toString(),
        message: error.message,
      });

      rejectRequest(error);
    });

    request.write(JSON.stringify(body));
    request.end();
  });
};
