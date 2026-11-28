
export const TizoraProgramErrorCode = {
  InvalidProgramData: 6000,
  Unauthorized: 6001,
  InvalidVersion: 6002
};

export type TizoraProgramErrorName = keyof typeof TizoraProgramErrorCode;
