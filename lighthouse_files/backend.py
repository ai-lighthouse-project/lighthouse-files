"""The Files app (app.toml): a folder's files, any of them opened -- a text file edited plain, saved whole (FileEdit's
`edit/text` and `edit/put`: no live document, no mode, no conflicts), any other shown -- with which actors changed
which files lately, and where. All of it lighthouse-fileedit's (the library lighthouse_fileedit: FileEdit, which serves its
panel's code too); its agents' one tool is files_open, and its agents' own edit tools are theirs (no guard). A plain program, run as its manifest says (`python -m lighthouse_files.backend`).

It takes over the Editor's instances (the app it was, before it and the LaTeX editor were made of it: `replaces`) that
the LaTeX editor does not want (a folder with no LaTeX source at its top: the LaTeX editor's `takes_over`; its own,
the default)."""

from lighthouse_app import connect

from lighthouse_fileedit import FileEdit


def setup(lighthouse):
    """The Files app's handlers, registered on `lighthouse`: FileEdit's, its files edited plain."""
    return FileEdit(lighthouse, called="Files app", tools=("open",), guard=False)


if __name__ == "__main__":
    lighthouse = connect()
    setup(lighthouse)
    lighthouse.run()
