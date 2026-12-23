const $ = id => document.getElementById(id);

let students = [];

try {
    students = JSON.parse(localStorage.getItem('students')) || [];
} catch (e) {
    students = [];
}

// Keep data from older versions
students.forEach(s => {
    if (!s.marks) {
        s.marks = {};
        (s.days || []).forEach(d => {
            s.marks[d] = 'Present';
        });
    }
});

let filter = 'All';
let history = [];

const now = new Date();

$('date').value = new Date(
    now.getTime() - now.getTimezoneOffset() * 60000
).toISOString().slice(0, 10);

// Remember old list (for Undo), make a change, save, redraw
function change(action) {
    history.push(JSON.stringify(students));
    action();
    save();
}

function save() {
    try {
        localStorage.setItem('students', JSON.stringify(students));
    } catch (e) {}

    show();
}

function make(tag, text, cls) {
    const el = document.createElement(tag);
    el.textContent = text || '';

    if (cls) el.className = cls;

    return el;
}

function show() {
    const date = $('date').value;

    const status = s => s.marks[date] || 'Unmarked';

    const count = word =>
        students.filter(s => status(s) === word).length;

    const percent = students.length
        ? Math.round(
            (count('Present') + count('Late')) /
            students.length * 100
        )
        : 0;

    $('sum').textContent =
        `✅ ${count('Present')} present · ` +
        `🕒 ${count('Late')} late · ` +
        `❌ ${count('Absent')} absent · ` +
        `⏳ ${count('Unmarked')} left`;

    $('meter').value = percent;
    $('percent').textContent = percent + '% of the class attended';

    $('undo').disabled = !history.length;

    const query = $('search').value.toLowerCase();

    const visible = students.filter(s =>
        s.name.toLowerCase().includes(query) &&
        (filter === 'All' || status(s) === filter)
    );

    $('list').replaceChildren(
        ...visible.map(s => {
            const marks = Object.values(s.marks);

            const rate = marks.length
                ? Math.round(
                    marks.filter(m => m !== 'Absent').length /
                    marks.length * 100
                )
                : 0;

            const li = make('li');

            const info = make(
                'small',
                !marks.length
                    ? 'No records yet'
                    : rate + '% attendance · late ' +
                      marks.filter(m => m === 'Late').length +
                      'x' + (rate < 75 ? ' ⚠ Low' : '')
            );

            const bar = make('progress');
            bar.max = 100;
            bar.value = rate;

            li.append(
                make('strong', s.name),
                info,
                bar
            );

            ['Present', 'Late', 'Absent'].forEach(word => {
                const b = make(
                    'button',
                    word,
                    word.toLowerCase()
                );

                b.setAttribute(
                    'aria-pressed',
                    status(s) === word
                );

                b.onclick = () =>
                    change(() => {
                        s.marks[date] = word;
                    });

                li.append(b);
            });

            const remove = make('button', '🗑');

            remove.setAttribute(
                'aria-label',
                'Remove ' + s.name
            );

            remove.onclick = () =>
                change(() => {
                    students.splice(students.indexOf(s), 1);
                });

            li.append(remove);

            return li;
        })
    );

    if (!visible.length) {
        $('list').append(
            make(
                'p',
                students.length
                    ? 'No students match.'
                    : 'Add your first student above.'
            )
        );
    }
}

// Add student
$('add').onsubmit = e => {
    e.preventDefault();

    const name = $('name').value.trim();

    if (!name) return;

    change(() => {
        students.push({
            name,
            marks: {}
        });
    });

    $('name').value = '';
};

// Mark all students present
$('all').onclick = () =>
    change(() => {
        students.forEach(s => {
            s.marks[$('date').value] = 'Present';
        });
    });

// Undo last action
$('undo').onclick = () => {
    if (!history.length) return;

    students = JSON.parse(history.pop());
    save();
};

// Search students
$('search').oninput = show;

// Change attendance date
$('date').onchange = show;

// Filter students
document.querySelectorAll('[data-filter]').forEach(b => {
    b.onclick = () => {
        filter = b.dataset.filter;

        document.querySelectorAll('[data-filter]').forEach(x => {
            x.setAttribute(
                'aria-pressed',
                x === b
            );
        });

        show();
    };
});

// Initial display
show();
