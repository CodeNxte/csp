/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
export async function generateContent(..._args: any[]): Promise<string> {
  return "";
}

export async function generateJson<T = any>(..._args: any[]): Promise<T> {
  return {} as T;
}
