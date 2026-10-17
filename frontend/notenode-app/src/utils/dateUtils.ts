export const formatShortDate = (
  createDate?: string | Date | null
): string => {
  if (!createDate) {
    return '';
  }

  return new Date(createDate)
    .toISOString()
    .split('T')[0];
};