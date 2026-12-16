module.exports = {
  preset: "jest-expo",

  setupFilesAfterEnv: [
    "@testing-library/jest-native/extend-expect"
  ],

  transformIgnorePatterns: [
    "node_modules/(?!(react-native|expo|@expo|expo-modules-core|expo-font|@react-native|@react-navigation|@expo/vector-icons)/)"
  ],

  moduleNameMapper: {
    "\\.(jpg|jpeg|png|gif|webp|svg)$": "<rootDir>/__mocks__/fileMock.js"
  },
  moduleNameMapper: {
  "^@react-native-async-storage/async-storage$":
    "<rootDir>/__mocks__/@react-native-async-storage/async-storage.js",
  "\\.(jpg|jpeg|png|gif|webp|svg)$":
    "<rootDir>/__mocks__/fileMock.js",
}
};