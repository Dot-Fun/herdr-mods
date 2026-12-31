#!/usr/bin/env python3
"""Tests for the parts of demo_window.py that keep the person's Herdr and names out of it."""
import contextlib, io, os, subprocess, sys, tempfile, unittest
from unittest import mock

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import demo_window as d


class DemoWindow(unittest.TestCase):
    def test_env_drops_everything_that_leads_to_the_real_herdr(self):
        with mock.patch.dict(os.environ, {"HC_SOCKET": "x", "HC_TERMINAL_ID": "t1", "HERDR_APP_HOME": "/real", "XDG_STATE_HOME": "/real", "SOME_API_KEY": "secret"}):
            e = d.env("/demo", "demo")
        self.assertEqual((e["HOME"], e["HC_SESSION"], e["HERDR_APP_HOME"]), ("/demo", "demo", "/demo/.config/herdr-app"))
        self.assertFalse({"HC_SOCKET", "HC_TERMINAL_ID", "XDG_STATE_HOME", "SOME_API_KEY"} & set(e))

    def test_leaks_finds_names_in_any_case_and_skips_short_ones(self):
        self.assertEqual(d.leaks("cd /Users/Sam-Smith/app", {"sam-smith", "studio"}), ["sam-smith"])
        self.assertEqual(d.leaks("a me b", {"me"}), [])

    def test_down_keeps_a_folder_it_did_not_make(self):
        with tempfile.TemporaryDirectory() as root, mock.patch.multiple(d, ROOT=root, MARK=f"{root}/.herdr-demo"):
            with self.assertRaises(SystemExit):
                d.down()
            self.assertTrue(os.path.isdir(root))

    def test_only_a_private_folder_of_this_account_is_trusted(self):
        with tempfile.TemporaryDirectory() as top:
            root, link = f"{top}/demo", f"{top}/link"
            os.mkdir(root, 0o700)
            open(f"{root}/.herdr-demo", "w").close()
            os.symlink(root, link)
            with mock.patch.multiple(d, ROOT=root, MARK=f"{root}/.herdr-demo"):
                self.assertTrue(d.made_by_me())
                with mock.patch.object(os, "getuid", return_value=os.getuid() + 1):
                    self.assertFalse(d.made_by_me())
                os.chmod(root, 0o777)
                self.assertFalse(d.made_by_me())
                os.chmod(root, 0o700)
            with mock.patch.multiple(d, ROOT=link, MARK=f"{link}/.herdr-demo"):
                self.assertFalse(d.made_by_me())

    def test_agent_reports_its_state_and_shows_its_text(self):
        with tempfile.NamedTemporaryFile("w") as f:
            f.write("\\033[32mhi\\033[0m it's 100% done")
            f.flush()
            out = subprocess.run(d.agent("working", f.name), input="", capture_output=True, text=True).stdout
            plain = subprocess.run(d.agent("none", f.name), input="", capture_output=True, text=True).stdout
        self.assertIn("]7501;state=working:app=claude-code", out)
        self.assertIn("\x1b[32mhi\x1b[0m it's 100% done", out)
        self.assertNotIn("7501", plain)
        with self.assertRaises(SystemExit):
            d.agent("busy", __file__)

    def test_commands_need_a_demo_window(self):
        with mock.patch.multiple(d, ROOT="/nowhere", MARK="/nowhere/mark"), contextlib.redirect_stderr(io.StringIO()):
            for args in (["app", "status"], ["hc", "ls"], ["shot", "x.png"]):
                with self.assertRaises(SystemExit):
                    d.main(args)


if __name__ == "__main__":
    unittest.main()
