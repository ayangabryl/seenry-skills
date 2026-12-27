import importlib.util
import io
import json
import os
import tempfile
import unittest
from contextlib import redirect_stdout, redirect_stderr
from pathlib import Path
from unittest.mock import patch
from urllib.error import HTTPError
from urllib.parse import parse_qs, urlparse

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('seenry_assets', ROOT / 'skills/seenry-assets/scripts/assets.py')
assets = importlib.util.module_from_spec(spec)
spec.loader.exec_module(assets)


class AssetsTool(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.out = Path(self.temp.name)
    def tearDown(self):
        self.temp.cleanup()

    def test_icons_outside_the_permissive_allowlist_are_refused(self):
        err = io.StringIO()
        with patch.object(assets, 'fetch') as fetch, redirect_stderr(err), redirect_stdout(io.StringIO()):
            assets.main(['icon', 'someset:thing', '--out', str(self.out)])
        fetch.assert_not_called()
        self.assertIn('permissive allowlist', err.getvalue())

    def test_icon_download_records_license(self):
        def fake(url, *args, **kwargs):
            if 'collection?' in url:
                return json.dumps({'info': {'name': 'Lucide', 'license': {'spdx': 'ISC'}}}).encode(), 'application/json'
            return b'<svg xmlns="http://www.w3.org/2000/svg"/>', 'image/svg+xml'
        with patch.object(assets, 'fetch', side_effect=fake), redirect_stdout(io.StringIO()):
            assets.main(['icon', 'lucide:play', '--out', str(self.out)])
        manifest = json.loads((self.out / 'manifest.json').read_text())
        self.assertEqual(manifest[0]['file'], 'lucide-play.svg')
        self.assertEqual(manifest[0]['license'], 'ISC')
        self.assertTrue((self.out / 'lucide-play.svg').is_file())

    def test_image_search_keeps_provenance_and_skips_small_files(self):
        results = {'results': [
            {'id': 'aaaaaaaa1', 'title': 'Tiny', 'width': 300, 'url': 'https://x/tiny.jpg'},
            {'id': 'bbbbbbbb2', 'title': 'Harbor fog', 'width': 1600, 'height': 1067, 'url': 'https://x/fog.jpg',
             'creator': 'A. Person', 'foreign_landing_url': 'https://x/page', 'license': 'cc0', 'license_version': '1.0',
             'provider': 'flickr', 'category': 'photograph'}]}
        def fake(url, *args, **kwargs):
            return (json.dumps(results).encode(), 'application/json') if 'openverse' in url else (b'jpeg', 'image/jpeg')
        with patch.object(assets, 'fetch', side_effect=fake), redirect_stdout(io.StringIO()):
            assets.main(['images', 'harbor fog', '--count', '2', '--out', str(self.out)])
        manifest = json.loads((self.out / 'manifest.json').read_text())
        self.assertEqual(len(manifest), 1)
        self.assertEqual(manifest[0]['license'], 'CC0 1.0')
        self.assertEqual(manifest[0]['source_page'], 'https://x/page')
        assets.main(['sheet', '--out', str(self.out)])
        self.assertIn('harbor-fog', (self.out / 'contact.html').read_text())

    def test_a_large_photo_search_stays_inside_the_limit_for_visitors_without_an_account(self):
        # Openverse answers 401 above 20 results a page, so ten photographs used to fail every time.
        asked = []
        def fake(url, *args, **kwargs):
            if 'openverse' not in url:
                return b'jpeg', 'image/jpeg'
            query = parse_qs(urlparse(url).query)
            size, page = int(query['page_size'][0]), int(query['page'][0])
            asked.append((size, page))
            small = [{'id': f'{page}small{n:03}', 'title': 'Small', 'width': 90, 'url': 'https://x/s.jpg'} for n in range(size - 6)]
            large = [{'id': f'{page}{n}largefile', 'title': f'Harbor {page} {n}', 'width': 1600, 'url': 'https://x/l.jpg', 'license': 'cc0'} for n in range(6)]
            return json.dumps({'results': small + large, 'page_count': 9}).encode(), 'application/json'
        with patch.object(assets, 'fetch', side_effect=fake), redirect_stdout(io.StringIO()):
            assets.main(['images', 'harbor', '--count', '10', '--out', str(self.out)])
        self.assertEqual(asked, [(20, 1), (20, 2)])
        self.assertEqual(len(json.loads((self.out / 'manifest.json').read_text())), 10)

    def refused(self, command, answer):
        """Run a command against a source that will not answer. Returns the message and how often it asked."""
        with patch.object(assets, 'fetch', side_effect=answer) as fetch, redirect_stdout(io.StringIO()), self.assertRaises(SystemExit) as stop:
            assets.main([*command, '--out', str(self.out)])
        return str(stop.exception), fetch.call_count

    def test_a_refusal_says_why_and_what_to_do_next_and_is_not_repeated(self):
        def blocked(url, *args, **kwargs):
            raise HTTPError(url, 429, 'Too Many Requests', {}, None)
        def robots(url, *args, **kwargs):
            return b'<html>Checking your browser</html>', 'text/html'
        for command in (['images', 'harbor'], ['art', 'harbor'], ['art-set', '--subject', 'harbor boat']):
            for answer, reason in ((blocked, 'too many requests'), (robots, 'check for robots')):
                message, asked = self.refused(command, answer)
                self.assertIn(reason, message)
                self.assertIn('Do not repeat the search in a loop', message)
                self.assertIn('no picture at all', message)
                self.assertEqual(asked, 1, command)

    def test_a_museum_that_stops_sending_pictures_is_left_alone(self):
        asked = []
        def fake(url, *args, **kwargs):
            asked.append(url)
            if '/search?' in url:
                return json.dumps({'objectIDs': list(range(40))}).encode(), 'application/json'
            if '/objects/' in url:
                return json.dumps({'isPublicDomain': True, 'primaryImage': 'https://x/p.jpg', 'title': 'Boats', 'artistDisplayName': 'Claude Monet', 'classification': 'Paintings'}).encode(), 'application/json'
            raise HTTPError(url, 403, 'Forbidden', {}, None)
        for command in (['art', 'harbor'], ['art-set']):
            asked.clear()
            with redirect_stderr(io.StringIO()):
                message, _ = self.refused(command, fake)
            self.assertIn('three pictures in a row', message)
            self.assertEqual(sum(url.endswith('p.jpg') for url in asked), 3)

    def test_an_art_set_with_nothing_in_it_ends_quietly(self):
        err = io.StringIO()
        with patch.object(assets, 'fetch', return_value=(b'{"objectIDs": null}', 'application/json')), redirect_stdout(io.StringIO()), redirect_stderr(err):
            assets.main(['art-set', '--subject', 'forklift', '--out', str(self.out)])
        self.assertIn('Nothing found for "forklift"', err.getvalue())
        self.assertFalse((self.out / 'manifest.json').exists())

    def test_generate_without_a_key_explains_fallbacks(self):
        with patch.dict(os.environ, {}, clear=True), self.assertRaisesRegex(SystemExit, 'No image provider key'):
            assets.main(['generate', 'a quiet harbor', '--out', str(self.out)])

    def test_generate_dry_run_picks_available_provider(self):
        out = io.StringIO()
        with patch.dict(os.environ, {'GEMINI_API_KEY': 'test'}, clear=True), redirect_stdout(out):
            assets.main(['generate', 'a quiet harbor', '--dry-run'])
        self.assertEqual(json.loads(out.getvalue())['provider'], 'gemini')


if __name__ == '__main__':
    unittest.main()
