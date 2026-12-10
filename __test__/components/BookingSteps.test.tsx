import { fireEvent, render, screen } from "@testing-library/react";
import S3DrivingLicence from "@/components/BookingFlow/steps/S3DrivingLicence";
import S4RidingGear from "@/components/BookingFlow/steps/S4RidingGear";
import S6RidingExperience from "@/components/BookingFlow/steps/S6RidingExperience";
import S7SpecialRequests from "@/components/BookingFlow/steps/S7SpecialRequests";
import type { Motorcycle } from "@/types/motorcycle";

const motorcycle = {
  licence: "A2",
  licenceRequirements: { availableCategories: ["A2", "A"] },
} as unknown as Motorcycle;

describe("S3DrivingLicence", () => {
  test("shows the required licence category", () => {
    render(<S3DrivingLicence onContinue={() => {}} motorcycle={motorcycle} />);

    expect(screen.getByText("A2 / A")).toBeInTheDocument();
  });

  test("shows the three licence origins", () => {
    render(<S3DrivingLicence onContinue={() => {}} motorcycle={motorcycle} />);

    expect(screen.getAllByRole("radio")).toHaveLength(3);
  });

  test("Continue is disabled until origin and confirmation are given", () => {
    render(<S3DrivingLicence onContinue={() => {}} motorcycle={motorcycle} />);
    const button = screen.getByRole("button", { name: "Continue" });

    expect(button).toBeDisabled();

    fireEvent.click(screen.getByRole("radio", { name: "Swedish licence" }));
    expect(button).toBeDisabled();

    fireEvent.click(screen.getByRole("checkbox"));
    expect(button).toBeEnabled();
  });

  test("asks for a passport for a licence from outside the EU/EEA", () => {
    render(<S3DrivingLicence onContinue={() => {}} motorcycle={motorcycle} />);

    fireEvent.click(screen.getByRole("radio", { name: "Licence from outside the EU/EEA" }));

    expect(screen.getByText("Passport needed.")).toBeInTheDocument();
  });

  test("shows that the dealer checks the licence", () => {
    render(<S3DrivingLicence onContinue={() => {}} motorcycle={motorcycle} />);

    expect(screen.getByRole("note")).toHaveTextContent("The dealer checks your licence");
  });

  test("sends the answers on Continue", () => {
    const onContinue = jest.fn();
    render(<S3DrivingLicence onContinue={onContinue} motorcycle={motorcycle} initialOrigin="eu" />);

    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    expect(onContinue).toHaveBeenCalledWith({
      summary: "EU/EEA licence · A2 / A",
      answers: { licenceConfirmed: true, licenceCategories: "A2 / A", licenceOrigin: "eu" },
    });
  });
});

describe("S4RidingGear", () => {
  test("lists required and recommended gear", () => {
    render(
      <S4RidingGear
        onContinue={() => {}}
        gearRequirements={[
          { equipment: "Helmet", requirement: "required" },
          { equipment: "Boots", requirement: "recommended" },
        ]}
      />,
    );

    expect(screen.getByText("Helmet")).toBeInTheDocument();
    expect(screen.getByText("Required")).toBeInTheDocument();
    expect(screen.getByText("Recommended")).toBeInTheDocument();
  });

  test("Continue waits for an answer", () => {
    const onContinue = jest.fn();
    render(<S4RidingGear onContinue={onContinue} />);

    expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "I need to borrow gear" }));
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    expect(onContinue).toHaveBeenCalledWith({
      summary: "I need to borrow gear",
      answers: { gear: "I need to borrow gear" },
    });
  });

  test("remembers the answer from the last booking", () => {
    render(<S4RidingGear onContinue={() => {}} initialGear="I have my own gear" />);

    expect(screen.getByRole("button", { name: "Continue" })).toBeEnabled();
  });
});

describe("S6RidingExperience", () => {
  test("Continue waits for all three answers", () => {
    const onContinue = jest.fn();
    render(<S6RidingExperience onContinue={onContinue} />);
    const [experience, owns, plans] = screen.getAllByRole("combobox");

    fireEvent.change(experience, { target: { value: "1–3 years" } });
    fireEvent.change(owns, { target: { value: "No" } });
    expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();

    fireEvent.change(plans, { target: { value: "Maybe later" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    expect(onContinue).toHaveBeenCalledWith({
      summary: "1–3 years riding experience · Does not own a motorcycle · Maybe later",
      answers: { experience: "1–3 years", ownsMotorcycle: false, purchaseIntention: "Maybe later" },
    });
  });

  test("fills in the answers from the last booking", () => {
    render(
      <S6RidingExperience
        onContinue={() => {}}
        initial={{ experience: "Beginner", ownsMotorcycle: true, purchaseIntention: "Just exploring" }}
      />,
    );

    expect(screen.getByRole("button", { name: "Continue" })).toBeEnabled();
  });
});

describe("S7SpecialRequests", () => {
  test("Continue waits for a choice", () => {
    render(<S7SpecialRequests onContinue={() => {}} />);

    expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();
  });

  test("sends no special request", () => {
    const onContinue = jest.fn();
    render(<S7SpecialRequests onContinue={onContinue} />);

    fireEvent.click(screen.getByRole("button", { name: "No special requests" }));
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    expect(onContinue).toHaveBeenCalledWith({
      summary: "No special requests",
      answers: { hasSpecialRequest: false, specialRequest: "" },
    });
  });

  test("sends the written request and counts the letters", () => {
    const onContinue = jest.fn();
    render(<S7SpecialRequests onContinue={onContinue} />);

    fireEvent.click(screen.getByRole("button", { name: "I have a special request" }));
    fireEvent.change(screen.getByLabelText("Please describe your request"), {
      target: { value: "  Can I bring a friend?  " },
    });

    expect(screen.getByText("25/1000")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    expect(onContinue).toHaveBeenCalledWith({
      summary: "Special request: Can I bring a friend?",
      answers: { hasSpecialRequest: true, specialRequest: "Can I bring a friend?" },
    });
  });
});
