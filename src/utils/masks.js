const onlyDigits = (value, max) => value.replace(/\D/g, "").slice(0, max);

// Celular (11 dígitos): (11) 91234-5678 | Fixo (10): (11) 1234-5678
export const maskPhone = (input) => {
  const value = onlyDigits(input, 11);
  const splitAt = value.length === 11 ? 7 : 6;
  if (value.length > splitAt) {
    return `(${value.slice(0, 2)}) ${value.slice(2, splitAt)}-${value.slice(splitAt)}`;
  }
  if (value.length > 2) return `(${value.slice(0, 2)}) ${value.slice(2)}`;
  return value;
};

export const maskCep = (input) => {
  const value = onlyDigits(input, 8);
  return value.length > 5 ? `${value.slice(0, 5)}-${value.slice(5)}` : value;
};
