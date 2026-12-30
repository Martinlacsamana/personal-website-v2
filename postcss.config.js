module.exports = {
  plugins: {
    "@tailwindcss/postcss": { optimize: false },
    [require.resolve("./styles/tailwind-compat.cjs")]: {},
  },
};
