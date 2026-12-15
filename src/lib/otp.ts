/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
export const OTP_MAX_ATTEMPTS = 5;
export const otpHashMatches: (...args: any[]) => any = (..._args: any[]) => false;
export const issueOtp: (...args: any[]) => any = async (..._args: any[]) => ({
  code: "000000",
  expiresAt: new Date(Date.now() + 600_000),
});
