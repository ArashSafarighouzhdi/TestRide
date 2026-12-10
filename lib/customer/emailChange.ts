export const emailChangeNotice = (oldEmail: string, newEmail: string) => {
  return `${newEmail} replaces ${oldEmail} in your profile. From now on all emails go to the new address, also emails about your earlier bookings.`;
};
