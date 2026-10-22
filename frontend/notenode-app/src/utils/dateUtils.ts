export const formatShortDate = (createDate?: string | Date | null): string => {
  if (!createDate) {
    return '';
  }

  // `split('T')[0]` is `string | undefined` under noUncheckedIndexedAccess even though an ISO string always has a
  // 'T', so the empty string is the type checker's arm and not a runtime one. What this function ALSO still does -
  // reading a naive local timestamp through a UTC round trip and so printing the previous day (candidate D-28, P5)
  // - is a different defect and is deliberately NOT touched here (D18: no fix rides a refactor).
  return new Date(createDate).toISOString().split('T')[0] ?? '';
};
