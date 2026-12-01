
// Atajo para localizar elementos HTML por su identificador.
const $ = id => document.getElementById(id);

// Variables principales de la aplicación.
let tasks = [];
let view = 'all';
let editing = null;
let month = new Date();

// Establece el primer día del mes para el calendario.
month.setDate(1);

// ALMACENAMIENTO LOCAL

// Recupera las tareas guardadas en el navegador.
try {
    tasks = JSON.parse(
        localStorage.getItem('tasksmart-visual') || '[]'
    );

    if (!Array.isArray(tasks)) {
        tasks = [];
    }

} catch (e) {
    $('error').textContent =
        'No se pudo leer el almacenamiento local.';
}

// Guarda las tareas y actualiza la interfaz.
function save() {
    try {
        localStorage.setItem(
            'tasksmart-visual',
            JSON.stringify(tasks)
        );

        $('error').textContent = '';

    } catch (e) {
        $('error').textContent =
            'El explorador no permite guardar datos permanentemente.';
    }

    render();
}

// 3. CÁLCULO DE FECHAS Y PRIORIDADES

// Calcula los días restantes para entregar una tarea.
function days(t) {
    const d = new Date();

    return (
        Date.parse(t.fecha) -
        Date.UTC(
            d.getFullYear(),
            d.getMonth(),
            d.getDate()
        )
    ) / 86400000;
}

// Determina la prioridad según los días restantes y el nivel de dificultad de la tarea.
function priority(d, n) {

    if (d <= 1 || (d <= 3 && n === 'alta')) {
        return 'alta';

    } else if (d <= 5 || n === 'alta') {
        return 'media';

    } else {
        return 'baja';
    }
}

// Representación numérica de las prioridades.
const rank = {
    alta: 1,
    media: 2,
    baja: 3
};

// Obtiene la prioridad de una tarea.
const p = t => priority(days(t), t.dificultad);


// ORDENAMIENTO DE TAREAS
// Ordena las tareas utilizando una función de orden superior.
// Primero las pendientes, después la prioridad y la fecha.
const ordered = xs => [...xs].sort((a, b) => {

    return (
        Number(a.done) - Number(b.done) ||
        rank[p(a)] - rank[p(b)] ||
        days(a) - days(b)
    );

});

// CREACIÓN DE ELEMENTOS HTML
// Crea elementos HTML dinámicamente.
function el(tag, text = '', cls = '') {

    const e = document.createElement(tag);

    e.textContent = text;
    e.className = cls;

    return e;
}

// Crea botones y asigna su evento de clic.
function btn(text, fn, cls = '') {

    const b = el('button', text, cls);

    b.onclick = fn;

    return b;
}

// RESTABLECIMIENTO DEL FORMULARIO
// Limpia el formulario y finaliza el modo de edición.
function reset() {

    editing = null;

    $('form').reset();

    $('heading').textContent = 'Nueva tarea';

    $('cancel').hidden = true;
}

// Evento del botón cancelar.
$('cancel').onclick = reset;

// REGISTRO Y ACTUALIZACIÓN DE TAREAS
// Evento que se ejecuta al enviar el formulario.
$('form').onsubmit = e => {

    // Evita que la página se recargue.
    e.preventDefault();

    // Obtiene los datos del formulario.
    const t = Object.fromEntries(
        new FormData(e.target)
    );

    // Verifica que los campos no estén vacíos.
    if (!t.nombre.trim() || !t.materia.trim()) {
        return;
    }

    // Actualiza una tarea existente.
    if (editing !== null) {

        tasks = tasks.map(x =>
            x.id === editing
                ? { ...x, ...t }
                : x
        );

    } else {

        // Registra una nueva tarea.
        tasks = [
            ...tasks,
            {
                ...t,
                id: Date.now(),
                done: false
            }
        ];
    }

    // Limpia el formulario.
    reset();

    // Regresa a la vista general.
    view = 'all';

    // Guarda los cambios.
    save();
};

// VISUALIZACIÓN DE TAREAS Y ESTADÍSTICAS


function render() {

    // Obtiene las tareas pendientes y las ordena.
    const pending = ordered(
        tasks.filter(t => !t.done)
    );

    // Actualiza los contadores.
    $('total').textContent = tasks.length;

    $('pending').textContent = pending.length;

    $('done').textContent =
        tasks.length - pending.length;

    // Recomendación de la tarea más importante.
    if (pending.length > 0) {

        $('recommend').textContent =
            'Realiza primero: ' +
            pending[0].nombre +
            '. Prioridad ' +
            p(pending[0]) +
            '.';

    } else {

        $('recommend').textContent =
            'No tienes tareas pendientes.';
    }



    // Actualización del menú de navegación.

    document.querySelectorAll('nav button').forEach(b => {

        b.classList.toggle(
            'active',
            b.dataset.view === view
        );

    });


   
    // Preparación del contenedor de tareas.
    const list = $('list');

    list.replaceChildren();

    $('listtitle').textContent =
        view === 'calendar'
            ? 'Calendario de entregas'
            : 'Mis actividades';


    // Muestra el calendario si está seleccionado.
    if (view === 'calendar') {

        calendar(list);

        return;
    }

    // Filtrado de tareas según la vista seleccionada.

    const rows = ordered(
        tasks.filter(t =>
            view === 'all' ||
            (view === 'done' ? t.done : !t.done)
        )
    );



    // Creación de las filas de cada tarea.
    for (const t of rows) {

        const row = el(
            'div',
            '',
            'task' + (t.done ? ' finished' : '')
        );

        const info = el('div', '', 'info');

        // Información de la tarea.
        info.append(

            el('strong', t.nombre),

            el(
                'p',
                t.materia +
                ' · ' +
                t.fecha +
                ' · ' +
                (
                    days(t) < 0
                        ? 'Vencida'
                        : days(t) + ' días restantes'
                )
            ),

            el('p', t.descripcion)
        );

        // Etiqueta de prioridad.

        const etiqueta = el(
            'span',
            t.done ? 'Completada' : p(t),
            'tag ' + (t.done ? 'baja' : p(t))
        );


        // Botón completar o reabrir tarea.

        const completar = btn(

            t.done ? 'Reabrir' : 'Completar',

            () => {

                tasks = tasks.map(x =>
                    x.id === t.id
                        ? { ...x, done: !x.done }
                        : x
                );

                save();
            }
        );



        // Botón editar tarea.
        const editar = btn('Editar', () => {

            editing = t.id;

            const campos = [
                'nombre',
                'materia',
                'fecha',
                'dificultad',
                'descripcion'
            ];

            for (const k of campos) {

                $('form').elements[k].value = t[k];
            }

            $('heading').textContent = 'Editar tarea';

            $('cancel').hidden = false;
        });

        // Botón eliminar tarea.
        const eliminar = btn(

            'Eliminar',

            () => {

                if (confirm('¿Eliminar tarea?')) {

                    tasks = tasks.filter(
                        x => x.id !== t.id
                    );

                    if (editing === t.id) {
                        reset();
                    }

                    save();
                }
            },

            'delete'
        );


        // Agrega los elementos a la fila.
        row.append(
            info,
            etiqueta,
            completar,
            editar,
            eliminar
        );

        // Agrega la fila al contenedor principal.
        list.append(row);
    }


    // Mensaje cuando no existen tareas.
    if (rows.length === 0) {

        list.append(
            el('p', 'No hay tareas en esta sección.')
        );
    }
}

// GENERACIÓN DEL CALENDARIO
function calendar(list) {

    // Obtiene el año y el mes actual.
    const y = month.getFullYear();
    const m = month.getMonth();

    // Crea los contenedores del calendario.
    const bar = el('div', '', 'month');
    const grid = el('div', '', 'days');

    // Navegación entre meses.
    bar.append(

        // Botón para regresar al mes anterior.
        btn('←', () => {

            month.setMonth(m - 1);

            render();
        }),

        // Nombre del mes y año.
        el(
            'b',
            month.toLocaleDateString('es-MX', {
                month: 'long',
                year: 'numeric'
            })
        ),

        // Botón para avanzar al siguiente mes.
        btn('→', () => {

            month.setMonth(m + 1);

            render();
        })
    );


    // Encabezados de los días de la semana.

    const semana = [
        'Lun',
        'Mar',
        'Mié',
        'Jue',
        'Vie',
        'Sáb',
        'Dom'
    ];

    for (const d of semana) {

        grid.append(el('b', d));
    }


    // Espacios vacíos antes del primer día del mes.
    const inicio = (month.getDay() + 6) % 7;

    for (let i = 0; i < inicio; i++) {

        grid.append(el('div'));
    }

    // Generación de los días del mes.

    const diasDelMes =
        new Date(y, m + 1, 0).getDate();

    for (let d = 1; d <= diasDelMes; d++) {

        // Crea una celda para cada día.
        const cell = el('div', d, 'day');

        // Genera la fecha con formato AAAA-MM-DD.
        const key =
            `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

        // Busca las tareas correspondientes a esa fecha.
        tasks.filter(t => t.fecha === key)
            .forEach(t => {

                cell.append(
                    el('span', t.nombre)
                );

            });

        // Agrega el día al calendario.
        grid.append(cell);
    }

    // Muestra el calendario completo.
    list.append(bar, grid);
}

// NAVEGACIÓN DE LA APLICACIÓN

// Asigna un evento a cada botón del menú.
document.querySelectorAll('nav button').forEach(b => {

    b.onclick = () => {

        // Cambia la vista seleccionada.
        view = b.dataset.view;

        // Actualiza la interfaz.
        render();
    };

});
// INICIO DE LA APLICACIÓN
// Ejecuta la primera visualización al cargar la página.
render();
