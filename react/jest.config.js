module.exports = {
    roots: ["<rootDir>"],
    modulePathIgnorePatterns: ["<rootDir>/dist/"],
    testEnvironment: "jsdom",
    transform: {
        "^.+\\.(j|t)sx?$": ["babel-jest", { presets: ["@babel/preset-env"] }],
    },
    transformIgnorePatterns: [
        "/node_modules/(?!(html-react-parser|html-dom-parser|domhandler|domelementtype|domutils|dom-serializer|entities|htmlparser2|parse5)/)",
    ],
    setupFilesAfterEnv: ["@testing-library/jest-dom"],
    globals: {
        "ts-jest": {
            tsconfig: {
                jsx: "react-jsx",
            },
            useEsm: true,
        },
    },
};
