import { execFileSync } from "child_process";
import path from "path";

const runInNode = (script) =>
    execFileSync(process.execPath, ["-e", script], {
        cwd: path.resolve(__dirname, ".."),
        encoding: "utf8",
    });

test("jsdom parses and serializes HTML with the patched parser", () => {
    const container = document.createElement("div");
    container.innerHTML = "<table><tr><td>Tom &amp; Jerry</td></tr></table>";

    expect(container.querySelector("tbody td").textContent).toBe("Tom & Jerry");
    expect(container.innerHTML).toBe(
        "<table><tbody><tr><td>Tom &amp; Jerry</td></tr></tbody></table>"
    );
});

test.each(["./webpack.config.js", "./webpack.config.react.js"])(
    "%s preserves the SVG optimization settings",
    (configPath) => {
        const output = runInNode(`
            const config = require(${JSON.stringify(configPath)});
            const selected = Array.isArray(config) ? config[0] : config;
            const resolved = typeof selected === "function"
                ? selected({ production: "true" }, {})
                : selected;
            const rule = resolved.module.rules.find((item) => String(item.test) === String(/\\.svg$/));
            const svg = '<svg xmlns="http://www.w3.org/2000/svg"><title>Title</title><path fill="#ffffff" d="M0 0 L10 10"/></svg>';
            const fs = require("fs");
            const os = require("os");
            const path = require("path");
            const webpack = require("webpack");
            const dir = fs.mkdtempSync(path.join(os.tmpdir(), "madie-svg-test-"));
            (async () => {
                try {
                    const input = path.join(dir, "input.svg");
                    fs.writeFileSync(input, svg);
                    await new Promise((resolve, reject) => {
                        webpack({
                            mode: "development",
                            entry: input,
                            output: { path: dir, filename: "bundle.cjs", library: { type: "commonjs2" } },
                            module: { rules: [rule] },
                        }, (error, stats) => {
                            if (error) return reject(error);
                            if (stats.hasErrors()) return reject(new Error(stats.toString()));
                            resolve();
                        });
                    });
                    process.stdout.write(require(path.join(dir, "bundle.cjs")).default);
                } finally {
                    fs.rmSync(dir, { recursive: true, force: true });
                }
            })().catch((error) => {
                console.error(error);
                process.exitCode = 1;
            });
        `);

        expect(output).not.toContain("<title>");
        expect(output).toContain('fill="#ffffff"');
        expect(output).toContain('d="M0 0 L10 10"');
    }
);

test("upgraded selectors support SVG styles and webpack error formatting", () => {
    const output = runInNode(`
        const svg = '<svg xmlns="http://www.w3.org/2000/svg"><style>rect.foo { fill: red }</style><rect class="foo" width="10" height="10"/></svg>';
        const optimized = require("svgo").optimize(svg).data;
        const PrettyError = require("pretty-error");
        const formatted = new PrettyError().render(new Error("formatting check"));
        process.stdout.write(optimized + "\\n" + formatted);
    `);

    expect(output).toMatch(/red|#f00/);
    expect(output).toContain("formatting check");
});
