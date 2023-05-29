# Running tests and experiments

The WebdriverIO framework is used for running end-to-end tests and empirical experiments. However it can only run one or the other, which is determined in the `wdio.conf.ts` file.

## Tests

This is run by default and is set with the following line: `specs: ["./test/e2e/**/*.ts"],`

## Experiments

Change the `specs` attribute to: `specs: ["./test/experiments/**/*.ts"],`
