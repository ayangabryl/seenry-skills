import test from 'node:test';
import assert from 'node:assert/strict';
import {lovedItems} from '../skills/seenry/scripts/level.mjs';

const taste = `# Taste

## Never

- Three equal cards in a row

## Sites and images they love

- Agenti-quette: <https://www.agentiquette.dev/>
- Daman on X: <https://x.com/daman/status/1>
- hytte-hero.png, an image they uploaded: </api/account/taste/uploads/abc-123>
- Stripe, Seenry reference site/stripe.com, picture <https://cdn.seenry.design/preview/x.webp> (for the colour)
- clinic.png, an image they uploaded

## Not for them

- linear.app: <https://linear.app/>
`;

test('the level takes loved sites and pictures in order, skips social posts and anything without an address', () => {
  assert.deepEqual(lovedItems(taste), [
    {name: 'Agenti-quette', kind: 'site', url: 'https://www.agentiquette.dev/'},
    {name: 'hytte-hero.png', kind: 'picture', url: '/api/account/taste/uploads/abc-123'},
    {name: 'Stripe', kind: 'picture', url: 'https://cdn.seenry.design/preview/x.webp'},
  ]);
  assert.deepEqual(lovedItems('# Taste\n\nThey have not chosen anything yet.\n'), []);
});
