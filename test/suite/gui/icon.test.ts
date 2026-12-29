import * as assert from 'assert';
import { PNG } from 'pngjs';
import type { Uri } from 'vscode';
import { GuiFile, guiFileSchema } from '../../../src/hoiformat/gui';
import { parseHoi4File } from '../../../src/hoiformat/hoiparser';
import { convertNodeToJson } from '../../../src/hoiformat/schema';
import { renderIcon } from '../../../src/util/hoi4gui/icon';
import { Image, Sprite } from '../../../src/util/image/sprite';
import { StyleTable } from '../../../src/util/styletable';

suite('GUI icon rendering', () => {
    for (const [frame, expectedRed] of [
        [1, 10], [2, 20], [3, 30], [undefined, 10],
        [0, 10], [-1, 10], [1.5, 10], [4, 10],
    ] as const) {
        test(`renders frame ${frame} from a three-frame sprite`, async () => {
            assert.strictEqual(await renderRed(frame, 3), expectedRed);
        });
    }

    test('falls back to the only frame of a single-frame sprite', async () => {
        assert.strictEqual(await renderRed(2, 1), 10);
    });
});

async function renderRed(frame: number | undefined, count: number): Promise<number> {
    const gui = convertNodeToJson<GuiFile>(parseHoi4File(`
        guiTypes = { containerWindowType = {
            iconType = { spriteType = "GFX_test" ${frame === undefined ? '' : 'frame = ' + frame} }
        } }
    `), guiFileSchema);
    const icon = gui.guitypes[0].containerwindowtype[0].icontype[0];
    const png = new PNG({ width: count, height: 1 });
    for (let x = 0; x < count; x++) {
        png.data.set([(x + 1) * 10, 0, 0, 255], x * 4);
    }
    const sprite = new Sprite('test', new Image(PNG.sync.write(png), count, 1, {} as Uri), count);
    const styleTable = new StyleTable();
    const html = await renderIcon(icon, {
        orientation: 'upper_left',
        size: { width: 100, height: 100 },
    }, { styleTable, getSprite: async () => sprite });

    const styles = styleTable.toStyleElement('nonce');
    const match = /background-image: url\(data:image\/png;base64,([^)]+)\)/.exec(styles);
    assert.ok(html && match);
    return PNG.sync.read(Buffer.from(match[1], 'base64')).data[0];
}
