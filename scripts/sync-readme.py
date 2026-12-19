"""Reuse reviewed lines and translate new prose locally on the Actions runner."""
from pathlib import Path
import re
import subprocess


def previous_source():
    revision = subprocess.check_output(
        ['git', 'log', '-1', '--format=%H', '--', 'README.en.md'], text=True
    ).strip()
    return subprocess.check_output(['git', 'show', revision + ':README.md'], text=True)


def sync(previous, english, current, translate):
    if len(previous.splitlines()) != len(english.splitlines()):
        raise ValueError('Keep translated lines aligned with the Spanish README')
    memory = dict(zip(previous.splitlines(), english.splitlines()))
    output = []
    fenced = False
    for line in current.splitlines():
        if line.startswith('```'):
            fenced = not fenced
        if line in memory:
            output.append(memory[line])
        elif fenced or line.startswith('<') or not line.strip():
            output.append(line)
        else:
            parts = re.split(r'(`[^`]+`|\[[^\]]+\]\([^)]+\)|\*+|\||^#+ |^\d+\. |^- )', line)
            for i in range(0, len(parts), 2):
                value = parts[i].strip()
                if re.search('[a-zA-Záéíóúñ]', value):
                    parts[i] = parts[i].replace(value, translate(value).replace('\n', ' ').replace('|', '\\|'))
            output.append(''.join(parts))
    return '\n'.join(output) + '\n'


if __name__ == '__main__':
    from argostranslate import package, translate

    package.update_package_index()
    model = next(m for m in package.get_available_packages() if m.from_code == 'es' and m.to_code == 'en')
    package.install_from_path(model.download())
    target = Path('README.en.md')
    result = sync(previous_source(), target.read_text(), Path('README.md').read_text(),
                  lambda text: translate.translate(text, 'es', 'en'))
    target.write_text(result)
