"""Local Windows entry form. Video work runs in the same renderer as the skill."""

import os
import queue
import subprocess
import sys
import tempfile
import threading
from pathlib import Path
import tkinter as tk
from tkinter import filedialog, messagebox, ttk


class StoryWindow:
    def __init__(self, root, node, output):
        self.root, self.node = root, node
        self.output = tk.StringVar(value=output)
        self.title = tk.StringVar()
        self.status = tk.StringVar(value='')
        self.events = queue.Queue()
        self.busy = False
        self.job = None
        self.saved = None
        self.selected = None
        root.title('Bean-Head Cartoon Shorts')
        root.minsize(560, 490)
        root.geometry('680x550')
        root.configure(bg='#faf3df')
        root.columnconfigure(0, weight=1)
        root.rowconfigure(0, weight=1)
        frame = ttk.Frame(root, padding=22)
        frame.grid(sticky='nsew')
        frame.columnconfigure(0, weight=1)
        frame.rowconfigure(5, weight=1)
        ttk.Label(frame, text='Render a cartoon short', font=('Georgia', 23, 'bold')).grid(row=0, column=0, sticky='w')
        ttk.Label(frame, text='Paste your finished narration or open a story file.').grid(row=1, column=0, sticky='w', pady=(4, 13))
        ttk.Label(frame, text='Title (optional)').grid(row=2, column=0, sticky='w')
        self.title_box = ttk.Entry(frame, textvariable=self.title, width=40)
        self.title_box.grid(row=3, column=0, sticky='ew', pady=(4, 12))
        heading = ttk.Frame(frame)
        heading.grid(row=4, column=0, sticky='ew')
        heading.columnconfigure(0, weight=1)
        ttk.Label(heading, text='Narration').grid(row=0, column=0, sticky='w')
        self.open_button = ttk.Button(heading, text='Open file…', command=self.pick)
        self.open_button.grid(row=0, column=1)
        self.text = tk.Text(frame, wrap='word', height=9, undo=True, font=('Segoe UI', 11), padx=10, pady=9, borderwidth=1, relief='solid')
        self.text.grid(row=5, column=0, sticky='nsew', pady=(5, 12))
        folder = ttk.Frame(frame)
        folder.grid(row=6, column=0, sticky='ew')
        folder.columnconfigure(0, weight=1)
        ttk.Label(folder, text='Save videos to').grid(row=0, column=0, sticky='w')
        self.folder_entry = ttk.Entry(folder, textvariable=self.output)
        self.folder_entry.grid(row=1, column=0, sticky='ew', pady=(3, 0))
        self.folder_button = ttk.Button(folder, text='Choose…', command=self.browse)
        self.folder_button.grid(row=1, column=1, padx=(6, 0))
        row = ttk.Frame(frame)
        row.grid(row=7, column=0, sticky='ew', pady=(13, 0))
        row.columnconfigure(0, weight=1)
        self.render_button = ttk.Button(row, text='Render MP4', command=self.render)
        self.render_button.grid(row=0, column=1, sticky='e')
        self.play_button = ttk.Button(row, text='Open video', command=self.play, state='disabled')
        self.play_button.grid(row=0, column=2, padx=(6, 0))
        ttk.Label(frame, textvariable=self.status, wraplength=580).grid(row=8, column=0, sticky='w', pady=(8, 0))
        self.text.focus_set()
        self.root.protocol('WM_DELETE_WINDOW', self.close)
        self.root.after(120, self.poll)

    def browse(self):
        directory = filedialog.askdirectory(parent=self.root, title='Save videos to')
        if directory:
            self.output.set(directory)

    def pick(self):
        name = filedialog.askopenfilename(parent=self.root, filetypes=[('Stories', '*.json *.txt *.md'), ('All files', '*.*')])
        if not name:
            return
        try:
            path = Path(name)
            contents = path.read_text(encoding='utf-8-sig')
        except (OSError, UnicodeError) as error:
            messagebox.showerror('Open story', str(error), parent=self.root)
            return
        self.text.configure(state='normal')
        self.text.delete('1.0', 'end')
        self.selected = path if path.suffix.lower() == '.json' else None
        self.title.set('')
        if self.selected:
            self.text.insert('1.0', f'Storyboard file\n{path}\n\nOpen a text file to switch back to narration.')
            self.text.configure(state='disabled')
            self.title_box.configure(state='disabled')
        else:
            self.text.insert('1.0', contents)
            self.title_box.configure(state='normal')
        self.status.set('')

    def render(self):
        if self.busy:
            return
        narration = self.text.get('1.0', 'end-1c').strip()
        folder = self.output.get().strip()
        if not folder or (not self.selected and not narration):
            self.status.set('Enter narration and choose a save folder.')
            return
        self.busy = True
        self.saved = None
        self.play_button.configure(state='disabled')
        for button in (self.render_button, self.open_button, self.folder_button):
            button.configure(state='disabled')
        self.status.set('Preparing the story…')
        thread = threading.Thread(target=self.worker, args=(self.selected, narration, self.title.get().strip(), folder), daemon=True)
        thread.start()

    def worker(self, selected, narration, title, folder):
        try:
            with tempfile.TemporaryDirectory(prefix='bean-short-input-') as temp:
                source = selected or Path(temp, 'story.txt')
                if not selected:
                    source.write_text(narration, encoding='utf-8')
                args = [self.node, str(Path(__file__).with_name('render.cjs')), str(source), '--out-dir', folder]
                if title and not selected:
                    args.extend(['--title', title])
                with subprocess.Popen(args, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding='utf-8', errors='replace', creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0)) as job:
                    self.job = job
                    tail = []
                    for line in job.stdout:
                        item = line.strip()
                        if item:
                            tail = (tail + [item])[-4:]
                            self.events.put(('line', item))
                    if job.wait() != 0:
                        raise RuntimeError('\n'.join(tail) or 'The renderer stopped.')
        except Exception as error:
            self.events.put(('failed', str(error)))
        else:
            self.events.put(('done', ''))
        finally:
            self.job = None

    def poll(self):
        while not self.events.empty():
            event, message = self.events.get_nowait()
            if event == 'line':
                self.status.set(message)
                if message.startswith('Saved: '):
                    self.saved = message[7:]
            else:
                self.busy = False
                for button in (self.render_button, self.open_button, self.folder_button):
                    button.configure(state='normal')
                if event == 'failed':
                    self.status.set(message)
                    messagebox.showerror('Render failed', message, parent=self.root)
                elif self.saved:
                    self.play_button.configure(state='normal')
        self.root.after(120, self.poll)

    def play(self):
        if self.saved and Path(self.saved).is_file():
            os.startfile(self.saved)

    def close(self):
        if self.busy:
            self.status.set('The movie is rendering. This window can be minimized.')
        else:
            self.root.destroy()


if __name__ == '__main__':
    try:
        window = tk.Tk()
    except tk.TclError:
        sys.exit(3)
    StoryWindow(window, sys.argv[1], sys.argv[2])
    window.mainloop()
