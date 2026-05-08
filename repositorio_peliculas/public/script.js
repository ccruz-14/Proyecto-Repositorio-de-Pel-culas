// SELECCIÓN DE ELEMENTOS: Guardamos los contenedores del HTML en variables de JavaScript
const peliculas = document.getElementById("peliculas"); 
const buscar = document.getElementById("buscar");       

/**
 * CARGAR: Frontend.
 * Se encarga de pedir las películas al servidor y mostrarlas en pantalla.
 */
function cargar(texto=""){

    // Petición al servidor (Ruta GET /peliculas)
    // Usamos fetch para conectarnos a la API que creamos en app.js
    fetch("/peliculas?buscar="+texto)
    .then(r => r.json()) 
    .then(data => {

        // Limpieza
        // Vaciamos el contenedor para que no se encimen las búsquedas anteriores
        peliculas.innerHTML = "";

        // Recorremos cada película que nos mandó la base de datos
        data.forEach(p => {
            // Creamos el HTML de la "tarjeta" dinámicamente
            // Usamos p.actores.join(", ") para convertir la lista de actores en un texto estético.
            peliculas.innerHTML += `
                <div class="card">
                    <img src="${p.imagen}">
                    <h2>${p.nombre}</h2>
                    <p><b>Año:</b> ${p.anio}</p>
                    <p><b>Director:</b> ${p.director}</p>
                    <p><b>Actores:</b> ${p.actores.join(", ")}</p>
                    <p>${p.sinopsis}</p>
                </div>
            `;
        });
    });
}

/**
 * BÚSQUEDA:
 * Cada vez que el usuario suelta una tecla en el input de buscar,
 * se vuelve a llamar a la función cargar enviando el nuevo texto.
 */
buscar.onkeyup = () => {
    cargar(buscar.value);
}

// Llamamos a la función por primera vez al abrir la página 

cargar();