import importlib.util
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

sys.dont_write_bytecode = True
ROOT = Path(__file__).resolve().parents[1]

def module(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    result = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(result)
    return result

installer = module('seenry_install', ROOT / 'scripts/install.py')

class Installation(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.home = Path(self.temp.name) / 'home'
        self.home.mkdir()
    def tearDown(self):
        self.temp.cleanup()
    def test_dry_run_keeps_unrelated_skills(self):
        unrelated = self.home / '.codex/skills/unrelated'
        unrelated.mkdir(parents=True)
        (unrelated / 'SKILL.md').write_text('keep me', encoding='utf-8')
        plan = installer.plan(self.home)
        self.assertEqual(plan['status'], 'planned')
        self.assertEqual(plan['old'], [])
        self.assertEqual((unrelated / 'SKILL.md').read_text(encoding='utf-8'), 'keep me')
        self.assertFalse((self.home / '.agents/skills/seenry').exists())
    def test_shared_install_idempotence_and_rollback(self):
        unrelated = self.home / '.codex/skills/unrelated'
        unrelated.mkdir(parents=True)
        (unrelated / 'SKILL.md').write_text('keep me', encoding='utf-8')
        plan = installer.plan(self.home)
        manifest = installer.apply(plan)
        for name in installer.NAMES:
            canonical = self.home / '.agents/skills' / name
            for agent in installer.AGENTS[1:]:
                self.assertEqual((self.home / f'.{agent}/skills' / name).resolve(), canonical.resolve())
        self.assertEqual(installer.plan(self.home)['status'], 'unchanged')
        installer.undo(plan, manifest.parent)
        self.assertFalse((self.home / '.agents/skills/seenry').exists())
        self.assertEqual((unrelated / 'SKILL.md').read_text(encoding='utf-8'), 'keep me')
    def test_copy_mode_and_upgrade_rollback(self):
        first = installer.plan(self.home, link_mode='copy')
        installer.apply(first)
        with self.assertRaises(ValueError):
            installer.plan(self.home)
        second = installer.plan(self.home, replace=True)
        manifest = installer.apply(second)
        installer.undo(second, manifest.parent)
        for name in installer.NAMES:
            self.assertFalse((self.home / '.codex/skills' / name).is_symlink())
    def test_rollback_refuses_to_erase_later_edits(self):
        plan = installer.plan(self.home)
        manifest = installer.apply(plan)
        target = self.home / '.agents/skills/seenry/SKILL.md'
        target.write_text(target.read_text(encoding='utf-8') + '\nUser edit\n', encoding='utf-8')
        with self.assertRaisesRegex(ValueError, 'content changed'):
            installer.undo(plan, manifest.parent)
        self.assertTrue((self.home / '.codex/skills/seenry').is_symlink())
        self.assertIn('User edit', target.read_text(encoding='utf-8'))
    def test_runtime_bytecode_does_not_become_installed_source_or_block_rollback(self):
        source=self.home/'checkout';shutil.copytree(ROOT/'skills',source/'skills')
        cache=source/'skills/seenry/scripts/__pycache__';cache.mkdir(exist_ok=True)
        (cache/'local.pyc').write_bytes(b'local runtime cache')
        plan=installer.plan(self.home,source=source);manifest=installer.apply(plan)
        installed=self.home/'.agents/skills/seenry/scripts/__pycache__'
        self.assertFalse(installed.exists())
        installed.mkdir();(installed/'other.pyc').write_bytes(b'created by using the skill')
        self.assertEqual(installer.plan(self.home,source=source)['status'],'unchanged')
        installer.undo(plan,manifest.parent)
        self.assertFalse((self.home/'.agents/skills/seenry').exists())
    def test_failed_symlink_creation_rolls_back_partial_install(self):
        plan = installer.plan(self.home)
        with patch.object(Path, 'symlink_to', side_effect=OSError('no symlink privilege')):
            with self.assertRaises(OSError):
                installer.apply(plan)
        self.assertFalse((self.home / '.agents/skills/seenry').exists())
    def test_replace_archives_retired_skills_and_rollback_restores_them(self):
        self.assertIn('seenry-branding', installer.RETIRED)
        self.assertIn('seenry-decks', installer.RETIRED)
        retired_paths = [
            self.home / '.claude/skills' / installer.RETIRED[0],
            self.home / '.agents/skills' / 'seenry-branding',
            self.home / '.antigravity/skills' / 'seenry-decks',
        ]
        for retired in retired_paths:
            retired.mkdir(parents=True)
            (retired / 'SKILL.md').write_text('old specialist', encoding='utf-8')
        with self.assertRaisesRegex(ValueError, 'Retired Seenry skill'):
            installer.plan(self.home)
        plan = installer.plan(self.home, replace=True)
        manifest = installer.apply(plan)
        for retired in retired_paths:
            self.assertFalse(retired.exists())
        self.assertEqual(installer.plan(self.home)['status'], 'unchanged')
        installer.undo(plan, manifest.parent)
        for retired in retired_paths:
            self.assertEqual((retired / 'SKILL.md').read_text(encoding='utf-8'), 'old specialist')
    def test_missing_source_rejected_before_install(self):
        with self.assertRaises(ValueError):
            installer.plan(self.home, source=self.home)
        self.assertFalse((self.home / '.agents/skills/seenry').exists())
    def test_missing_backup_stops_rollback_before_removing_install(self):
        first = installer.plan(self.home)
        installer.apply(first)
        source = self.home / 'updated'
        shutil.copytree(ROOT / 'skills', source / 'skills')
        (source / 'skills/seenry/SKILL.md').write_text('updated skill', encoding='utf-8')
        second = installer.plan(self.home, source=source, replace=True)
        manifest = installer.apply(second)
        shutil.rmtree(manifest.parent / 'entries/agents/seenry')
        with self.assertRaisesRegex(ValueError, 'Missing archive'):
            installer.undo(second, manifest.parent)
        self.assertEqual((self.home / '.agents/skills/seenry/SKILL.md').read_text(encoding='utf-8'), 'updated skill')

class AgentInstructions(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.project = Path(self.temp.name)
        self.block = installer.index_block('~/.agents/skills')
    def tearDown(self):
        self.temp.cleanup()
    def run_install(self, remove=False):
        targets = installer.instruction_targets(self.project, remove=remove)
        installer.write_instructions(installer.plan_instructions(targets, self.block))
    def test_index_stays_short(self):
        inner = self.block.split('\n', 1)[1].rsplit('\n', 1)[0]
        self.assertLessEqual(len(inner.split()), 150)
    def test_insert_into_missing_file(self):
        self.run_install()
        self.assertEqual((self.project / 'AGENTS.md').read_text(encoding='utf-8'), self.block + '\n')
        self.assertFalse((self.project / 'CLAUDE.md').exists())
    def test_insert_into_existing_file_keeps_content(self):
        (self.project / 'AGENTS.md').write_text('# Rules\n\nUse tabs.\n', encoding='utf-8')
        self.run_install()
        self.assertEqual((self.project / 'AGENTS.md').read_text(encoding='utf-8'), '# Rules\n\nUse tabs.\n\n' + self.block + '\n')
    def test_update_in_place_touches_only_the_block(self):
        before, after = '# Rules\n\nUse tabs.\n\n', '\n\n## Later\n\nKeep me.\n'
        stale = installer.START + '\nold index\n' + installer.END
        (self.project / 'AGENTS.md').write_text(before + stale + after, encoding='utf-8')
        self.run_install()
        self.assertEqual((self.project / 'AGENTS.md').read_text(encoding='utf-8'), before + self.block + after)
    def test_idempotent(self):
        (self.project / 'AGENTS.md').write_text('# Rules\n', encoding='utf-8')
        self.run_install()
        once = (self.project / 'AGENTS.md').read_text(encoding='utf-8')
        self.assertEqual(installer.plan_instructions(installer.instruction_targets(self.project), self.block), [])
        self.run_install()
        self.assertEqual((self.project / 'AGENTS.md').read_text(encoding='utf-8'), once)
    def test_removal_restores_content_and_deletes_files_it_created(self):
        (self.project / 'AGENTS.md').write_text('# Rules\n\nUse tabs.\n', encoding='utf-8')
        (self.project / 'CLAUDE.md').write_text('# Claude\n', encoding='utf-8')
        self.run_install()
        self.assertIn(installer.START, (self.project / 'CLAUDE.md').read_text(encoding='utf-8'))
        self.run_install(remove=True)
        self.assertEqual((self.project / 'AGENTS.md').read_text(encoding='utf-8'), '# Rules\n\nUse tabs.\n')
        self.assertEqual((self.project / 'CLAUDE.md').read_text(encoding='utf-8'), '# Claude\n')
        fresh = self.project / 'fresh'
        fresh.mkdir()
        installer.write_instructions(installer.plan_instructions(installer.instruction_targets(fresh), self.block))
        installer.write_instructions(installer.plan_instructions(installer.instruction_targets(fresh, remove=True), self.block))
        self.assertEqual(list(fresh.iterdir()), [])
    def test_claude_md_that_imports_agents_md_gets_no_copy(self):
        (self.project / 'CLAUDE.md').write_text('@AGENTS.md\n\nMore.\n', encoding='utf-8')
        self.run_install()
        self.assertEqual((self.project / 'CLAUDE.md').read_text(encoding='utf-8'), '@AGENTS.md\n\nMore.\n')
        self.assertIn(installer.START, (self.project / 'AGENTS.md').read_text(encoding='utf-8'))
    def test_unbalanced_markers_are_left_alone(self):
        (self.project / 'AGENTS.md').write_text('x\n' + installer.START + '\nhalf\n', encoding='utf-8')
        with self.assertRaisesRegex(ValueError, 'Unbalanced'):
            installer.plan_instructions(installer.instruction_targets(self.project), self.block)
    def test_dry_run_diff_writes_nothing(self):
        changes = installer.plan_instructions(installer.instruction_targets(self.project), self.block)
        self.assertIn('+' + installer.START, installer.diff_instructions(changes))
        self.assertFalse((self.project / 'AGENTS.md').exists())
    def test_global_files_only_on_request(self):
        home = self.project / 'home'
        self.assertEqual([f.name for f, _ in installer.instruction_targets(self.project)], ['AGENTS.md'])
        names = [f.relative_to(home).as_posix() for f, _ in installer.instruction_targets(home=home)]
        self.assertEqual(names, ['.codex/AGENTS.md', '.claude/CLAUDE.md'])

@unittest.skipUnless(shutil.which('node'), 'needs Node')
class CanvasWritesTheInstallersBlock(unittest.TestCase):
    # canvas.mjs library and update write the always-on block through sync.mjs; with a different text the two tools
    # would rewrite each other's block on every run.
    def test_sync_mjs_block_is_install_py_block(self):
        with tempfile.TemporaryDirectory() as temp:
            home = Path(temp)
            (home / '.claude').mkdir()
            env = {**os.environ, 'HOME': str(home), 'USERPROFILE': str(home), 'CODEX_HOME': '', 'COPILOT_HOME': '',
                   'SEENRY_CONFIG_DIR': str(home / 'config'), 'PATH': str(home / 'bin')}
            sync = ROOT / 'skills/seenry-canvas/scripts/sync.mjs'
            done = subprocess.run([shutil.which('node'), str(sync), 'instructions'], cwd=home, env=env,
                                  capture_output=True, text=True, timeout=60)
            self.assertEqual(done.returncode, 0, done.stderr)
            written = (home / '.claude/CLAUDE.md').read_text(encoding='utf-8')
            self.assertEqual(written, installer.index_block((ROOT / 'skills').as_posix()) + '\n')

if __name__ == '__main__':
    unittest.main()
