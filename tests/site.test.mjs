// Checks the built site in dist/, so run `pnpm build` first.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';

const files = readdirSync('dist', { recursive: true }).map(String);
const read = (end) => files.filter((file) => file.endsWith(end)).map((file) => [file, readFileSync(`dist/${file}`, 'utf8')]);
const outside = /^\s*(?:https?:)?\/\//i;

test('pages have nothing that the policy blocks', () => {
    const pages = read('.html');
    assert.ok(pages.length > 0, 'dist/ has no pages');
    for (const [file, html] of pages) {
        for (const [tag, name] of html.matchAll(/<([a-z][a-z0-9-]*)\b(?:"[^"]*"|'[^']*'|[^'">])*>/gi)) {
            const attribute = (key) => new RegExp(`\\s${key}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag)?.slice(1).find((value) => value !== undefined);
            const where = `${file}: ${tag.slice(0, 120)}`;
            assert.ok(!/\s(?:style|on[a-z]+)\s*=/i.test(tag.replace(/"[^"]*"|'[^']*'/g, '""')), `inline style or handler in ${where}`);
            assert.notEqual(name.toLowerCase(), 'style', `inline style in ${where}`);
            if (name.toLowerCase() === 'script' && !attribute('src')) {
                assert.match(attribute('type') ?? '', /^application\/(?:ld\+)?json$/, `inline script in ${where}`);
            }
            const loads = attribute('src') ?? (name.toLowerCase() === 'link' && attribute('rel') !== 'canonical' ? attribute('href') : undefined);
            assert.ok(!outside.test(loads ?? ''), `another host in ${where}`);
        }
    }
});

test('styles load nothing from another host and hold no data: files', () => {
    const styles = read('.css');
    assert.ok(styles.length > 0, 'dist/ has no stylesheet');
    for (const [file, css] of styles) {
        assert.doesNotMatch(css, /(?:url\(\s*|@import\s+)["']?(?:data:|(?:https?:)?\/\/)/i, file);
    }
});

test('the workflow tests the pages and the image before a release', () => {
    const steps = readFileSync('.github/workflows/builddeploy.yml', 'utf8').split(/\n(?=\s+- )/);
    const at = (text) => steps.findIndex((step) => step.includes(text));
    for (const run of ['run: pnpm test', 'run: bash scripts/test-image.sh']) {
        assert.ok(at('run: pnpm build') < at(run) && at(run) < at('$/.github/workflows/release-images.yml'), `${run} must stand between the build and the release`);
        assert.doesNotMatch(steps[at(run)], /continue-on-error|\bif:|\|\|/, `${run} must always run and count`);
    }
    assert.match(readFileSync('.github/workflows/builddeploy.yml', 'utf8'), /\n  release:\n    needs: verify\n/);
});
