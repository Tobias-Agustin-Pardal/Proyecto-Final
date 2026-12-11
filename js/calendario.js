class SelectorPlazo extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        this.fechaActual = new Date();
        this.fechaInicio = null;
        this.fechaFin = null;
        this.meses = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
    }

    connectedCallback() {
        this.shadowRoot.innerHTML = `
            <style>
                :host { 
                    display: inline-block; 
                    font-family: system-ui, -apple-system, sans-serif; 
                    position: relative;
                    width: 100%;
                }
                
                /* Estilo del botón disparador */
                .btn-disparador {
                    width: 100%;
                    box-sizing: border-box;
                    padding: 10px 16px;
                    background-color: var(--verde-masclaro);
                    color: var(--marron-claro);
                    border: 1px solid var(--marron-oscuro);
                    border-radius: 6px;
                    font-size: 0.8rem;
                    font-weight: bold;
                    cursor: pointer;
                    transition: background 0.2s, color 0.2s;
                    text-align: center;
                }
                .btn-disparador:hover { 
                    background-color: var(--verde-oscuro); 
                    color: var(--verde-masclaro);
                }

                /* Contenedor flotante del calendario (Responsivo y Adaptable) */
                .calendario-dropdown { 
                    display: none;
                    position: absolute;
                    top: 100%;
                    left: 50%;
                    transform: translateX(-50%);
                    margin-top: 8px;
                    background: color-mix(in srgb, var(--verde-oscuro) 15%, #ffffff 85%);
                    backdrop-filter: blur(10px);
                    -webkit-backdrop-filter: blur(10px);
                    padding: 15px; 
                    border-radius: 8px; 
                    box-shadow: 0 10px 25px rgba(0,0,0,0.15); 
                    width: 90vw;
                    max-width: 300px;
                    box-sizing: border-box;
                    z-index: 999;
                }
                .visible { display: block; }

                /* Navegación del mes */
                .encabezado { 
                    display: flex; 
                    justify-content: space-between; 
                    align-items: center; 
                    margin-bottom: 10px; 
                    font-weight: bold;
                    color: var(--marron-oscuro);
                }
                .encabezado button { 
                    cursor: pointer; 
                    padding: 6px 12px; 
                    background: var(--verde-masclaro); 
                    color: var(--marron-oscuro); 
                    border: 1px solid var(--marron-oscuro); 
                    border-radius: 4px;
                    font-weight: bold;
                }
                .encabezado button:hover {
                    background: var(--verde-oscuro);
                    color: var(--verde-masclaro);
                }

                /* Cuadrículas responsivas */
                .dias-semana { 
                    display: grid; 
                    grid-template-columns: repeat(7, 1fr); 
                    text-align: center; 
                    font-weight: bold; 
                    font-size: 11px; 
                    color: var(--marron-claro); 
                    margin-bottom: 5px; 
                }
                .cuadricula-dias { 
                    display: grid; 
                    grid-template-columns: repeat(7, 1fr); 
                    gap: 4px; 
                    text-align: center; 
                }
                
                /* Celdas de los días */
                .dia { 
                    padding: 8px 0; 
                    font-size: 13px; 
                    border-radius: 4px; 
                    cursor: pointer; 
                    user-select: none;
                    color: var(--marron-oscuro);
                    transition: background 0.1s;
                }
                .dia:hover:not(.vacio) { 
                    background: var(--verde-masclaro); 
                }
                .vacio { cursor: default; }
                
                /* Estados de selección integrados con tus variables */
                .seleccionado { 
                    background: var(--verde-oscuro) !important; 
                    color: var(--verde-masclaro) !important;
                    font-weight: bold;
                }
                .en-rango { 
                    background: color-mix(in srgb, var(--verde-masclaro) 40%, transparent); 
                    color: var(--marron-oscuro);
                }
                
                /* Texto informativo inferior */
                .info-rango { 
                    margin-top: 15px; 
                    font-size: 12px; 
                    color: var(--marron-oscuro); 
                    text-align: center; 
                    font-weight: bold; 
                }

                /* Ajustes específicos para pantallas medianas/grandes de escritorio */
                @media (min-width: 480px) {
                    .btn-disparador {
                        width: auto;
                    }
                    .calendario-dropdown {
                        left: 0;
                        transform: none;
                        width: 300px;
                    }
                }
            </style>
            
            <!-- Botón que controla el despliegue -->
            <button type="button" class="btn-disparador" id="btn-toggle">Seleccionar período</button>

            <!-- Calendario Flotante -->
            <div class="calendario-dropdown" id="dropdown">
                <div class="encabezado">
                    <button type="button" id="btn-ant">&lt;</button>
                    <span id="mes-año"></span>
                    <button type="button" id="btn-sig">&gt;</button>
                </div>
                <div class="dias-semana">
                    <div>Do</div><div>Lu</div><div>Ma</div><div>Mi</div><div>Ju</div><div>Vi</div><div>Sá</div>
                </div>
                <div id="dias" class="cuadricula-dias"></div>
                <div id="info" class="info-rango">Selecciona fecha de inicio</div>
            </div>
        `;

        const btnToggle = this.shadowRoot.getElementById("btn-toggle");
        const dropdown = this.shadowRoot.getElementById("dropdown");

        // Evento para abrir y cerrar el dropdown
        btnToggle.addEventListener("click", (e) => {
            e.stopPropagation();
            dropdown.classList.toggle("visible");
        });

        // Cerrar el calendario si se hace clic fuera de él
        document.addEventListener("click", () => {
            dropdown.classList.remove("visible");
        });

        // Evitar que el dropdown se cierre al hacer clic dentro del propio calendario
        dropdown.addEventListener("click", (e) => {
            e.stopPropagation();
        });

        this.shadowRoot.getElementById("btn-ant").addEventListener("click", () => {
            this.fechaActual.setMonth(this.fechaActual.getMonth() - 1);
            this.renderizar();
        });

        this.shadowRoot.getElementById("btn-sig").addEventListener("click", () => {
            this.fechaActual.setMonth(this.fechaActual.getMonth() + 1);
            this.renderizar();
        });

        this.renderizar();
    }

    formatearFechaLocal(fecha) {
        if (!(fecha instanceof Date) || isNaN(fecha.getTime())) return "";
        var anio = fecha.getFullYear();
        var mes = String(fecha.getMonth() + 1).padStart(2, "0");
        var dia = String(fecha.getDate()).padStart(2, "0");
        return anio + "-" + mes + "-" + dia;
    }

    limpiarPlazo() {
        this.fechaInicio = null;
        this.fechaFin = null;
        var btnToggle = this.shadowRoot.getElementById("btn-toggle");
        var elInfo = this.shadowRoot.getElementById("info");
        if (btnToggle) btnToggle.textContent = "Seleccionar período";
        if (elInfo) elInfo.textContent = "Selecciona fecha de inicio";
        this.renderizar();
    }

    establecerPlazo(inicioStr, finStr) {
        if (!inicioStr || !finStr) {
            this.limpiarPlazo();
            return;
        }
        var partesIni = inicioStr.split("-");
        var partesFin = finStr.split("-");
        this.fechaInicio = new Date(Number(partesIni[0]), Number(partesIni[1]) - 1, Number(partesIni[2]));
        this.fechaFin = new Date(Number(partesFin[0]), Number(partesFin[1]) - 1, Number(partesFin[2]));
        this.fechaActual = new Date(this.fechaInicio.getTime());

        var btnToggle = this.shadowRoot.getElementById("btn-toggle");
        var elInfo = this.shadowRoot.getElementById("info");
        var textoInicio = this.fechaInicio.toLocaleDateString();
        var textoFin = this.fechaFin.toLocaleDateString();
        if (btnToggle) btnToggle.textContent = textoInicio + " - " + textoFin;
        if (elInfo) elInfo.textContent = "Plazo: " + textoInicio + " al " + textoFin;
        this.renderizar();
    }

    renderizar() {
        const elDias = this.shadowRoot.getElementById("dias");
        elDias.innerHTML = "";
        
        const año = this.fechaActual.getFullYear();
        const mes = this.fechaActual.getMonth();
        
        this.shadowRoot.getElementById("mes-año").textContent = `${this.meses[mes]} ${año}`;
        
        const primerDiaIndex = new Date(año, mes, 1).getDay();
        const ultimoDia = new Date(año, mes + 1, 0).getDate();

        for (let i = 0; i < primerDiaIndex; i++) {
            const div = document.createElement("div");
            div.classList.add("dia", "vacio");
            elDias.appendChild(div);
        }

        for (let dia = 1; dia <= ultimoDia; dia++) {
            const div = document.createElement("div");
            div.classList.add("dia");
            div.textContent = dia;
            
            const fechaIterada = new Date(año, mes, dia);

            if (this.fechaInicio && fechaIterada.getTime() === this.fechaInicio.getTime()) div.classList.add("seleccionado");
            if (this.fechaFin && fechaIterada.getTime() === this.fechaFin.getTime()) div.classList.add("seleccionado");
            if (this.fechaInicio && this.fechaFin && fechaIterada > this.fechaInicio && fechaIterada < this.fechaFin) div.classList.add("en-rango");

            div.addEventListener("click", () => this.seleccionarFecha(fechaIterada));
            elDias.appendChild(div);
        }
    }

    seleccionarFecha(fecha) {
        const elInfo = this.shadowRoot.getElementById("info");
        const btnToggle = this.shadowRoot.getElementById("btn-toggle");
        const dropdown = this.shadowRoot.getElementById("dropdown");

        if (!this.fechaInicio || (this.fechaInicio && this.fechaFin)) {
            this.fechaInicio = fecha;
            this.fechaFin = null;
            elInfo.textContent = "Inicio: " + fecha.toLocaleDateString() + " - Elige fecha de fin";
        } else if (this.fechaInicio && !this.fechaFin) {
            if (fecha < this.fechaInicio) {
                this.fechaInicio = fecha;
                elInfo.textContent = "Inicio: " + fecha.toLocaleDateString() + " - Elige fecha de fin";
            } else {
                this.fechaFin = fecha;
                
                const textoInicio = this.fechaInicio.toLocaleDateString();
                const textoFin = this.fechaFin.toLocaleDateString();
                
                elInfo.textContent = `Plazo: ${textoInicio} al ${textoFin}`;
                
                // Actualiza el texto del botón principal para mostrar el rango seleccionado
                btnToggle.textContent = `${textoInicio} - ${textoFin}`;
                
                // Cierra el calendario automáticamente al terminar la selección
                setTimeout(() => dropdown.classList.remove("visible"), 300);

                this.dispatchEvent(new CustomEvent("plazo-cambiado", {
                    detail: {
                        inicio: this.formatearFechaLocal(this.fechaInicio),
                        fin: this.formatearFechaLocal(this.fechaFin)
                    },
                    bubbles: true
                }));
            }
        }
        this.renderizar();
    }
}

customElements.define('selector-plazo', SelectorPlazo);