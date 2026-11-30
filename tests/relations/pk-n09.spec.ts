import { test, expect } from '../../src/fixtures/api.fixture';
import { Link, Move } from '../../src/domain/models';

test.describe('PK-N09 Nullable move power', () => {
    test('status move preserves null power without numeric coercion', async ({ api }) => {
        let move: Move & { damage_class: Link };

        await test.step('Retrieve a status move', async () => {
            move = await api.json<Move & { damage_class: Link }>('move/growl/');
            expect(move.name).toBe('growl');
        });

        await test.step('Verify status classification and nullable power', async () => {
            expect(move.damage_class.name).toBe('status');
            expect(move.power).toBeNull();
            expect(typeof move.power).not.toBe('number');
        });
    });
});
