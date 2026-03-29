let counter = 0;

document.getElementById('calculate').addEventListener('click', async () => {
    await getValuesToCalc();
});

document.getElementById('add').addEventListener('click', function () {
    inputBlock(counter);
    counter++;
});

function inputBlock(counter) {
    const blockId = 'user_input_' + counter;
    const newInput = document.createElement("div");

    newInput.setAttribute('id', blockId);
    newInput.setAttribute('class', 'equipment-card');
    newInput.innerHTML = `
        <div class="equipment-card-header">
            <h4>Equipment item</h4>
            <button class="delete-btn" type="button" onclick="document.getElementById('${blockId}').remove()">×</button>
        </div>

        <div class="equipment-grid">
            <div class="field">
                <label for="name${counter}">Equipment name</label>
                <input id="name${counter}" class="name" type="text">
            </div>

            <div class="field">
                <label for="nominal_efficiency${counter}">Nominal efficiency, ηn</label>
                <input id="nominal_efficiency${counter}" class="nominal_efficiency" type="number" step="0.01">
            </div>

            <div class="field">
                <label for="load_cower_coef${counter}">Power factor, cosφ</label>
                <input id="load_cower_coef${counter}" class="load_cower_coef" type="number" step="0.01">
            </div>

            <div class="field">
                <label for="number${counter}">Quantity, n</label>
                <input id="number${counter}" class="number" type="number" step="1">
            </div>

            <div class="field">
                <label for="nominal_capacity${counter}">Nominal capacity, Pn, kW</label>
                <input id="nominal_capacity${counter}" class="nominal_capacity" type="number" step="0.01">
            </div>

            <div class="field">
                <label for="utilization_factor${counter}">Utilization factor, Kv</label>
                <input id="utilization_factor${counter}" class="utilization_factor" type="number" step="0.01">
            </div>

            <div class="field">
                <label for="reactive_power_factor${counter}">Reactive power factor, tgφ</label>
                <input id="reactive_power_factor${counter}" class="reactive_power_factor" type="number" step="0.01">
            </div>
        </div>
    `;

    document.getElementById('inputs').appendChild(newInput);
    return blockId;
}

function resultsBlock(result, loadVoltage) {
    const container = document.getElementById('results');
    container.className = '';
    container.innerHTML = `
        <div class="result-group">
            <h3>Group Parameters</h3>
            <div class="result-item">
                <span>Group utilization factor for SHR1 = SHR2 = SHR3</span>
                <strong>${result.GroupUtilizationFactor}</strong>
            </div>
            <div class="result-item">
                <span>Effective number of electrical receivers for SHR1 = SHR2 = SHR3</span>
                <strong>${result.EffectiveNumber}</strong>
            </div>
            <div class="result-item">
                <span>Calculated active power coefficient for SHR1 = SHR2 = SHR3</span>
                <strong>${result.EPCalculationFactor}</strong>
            </div>
            <div class="result-item">
                <span>Estimated active load for SHR1 = SHR2 = SHR3</span>
                <strong>${result.EstimatedActiveLoad} kW</strong>
            </div>
            <div class="result-item">
                <span>Estimated reactive load for SHR1 = SHR2 = SHR3</span>
                <strong>${result.EstimatedReactiveLoad} kvar</strong>
            </div>
            <div class="result-item">
                <span>Full power for SHR1 = SHR2 = SHR3</span>
                <strong>${result.GroupFullPower} kVA</strong>
            </div>
            <div class="result-item">
                <span>Calculated group current for SHR1 = SHR2 = SHR3</span>
                <strong>${result.GroupCurrent} A</strong>
            </div>
        </div>

        <div class="result-group">
            <h3>Workshop Parameters</h3>
            <div class="result-item">
                <span>Workshop utilization factor</span>
                <strong>${result.WorkshopUtilizationFactor}</strong>
            </div>
            <div class="result-item">
                <span>Effective number of workshop electrical receivers</span>
                <strong>${result.WorkshopEffectiveNumber}</strong>
            </div>
            <div class="result-item">
                <span>Calculated active power coefficient for the workshop</span>
                <strong>${result.WorkshopCalculationFactor}</strong>
            </div>
            <div class="result-item">
                <span>Estimated active tyre load at ${loadVoltage} kV TP busbars</span>
                <strong>${result.EstimatedActiveTyreLoad} kW</strong>
            </div>
            <div class="result-item">
                <span>Estimated reactive tyre load at ${loadVoltage} kV TP busbars</span>
                <strong>${result.EstimatedReactiveTyreLoad} kvar</strong>
            </div>
            <div class="result-item">
                <span>Full power at ${loadVoltage} kV TP busbars</span>
                <strong>${result.WorkshopFullPower} kVA</strong>
            </div>
            <div class="result-item">
                <span>Calculated group current at ${loadVoltage} kV TP busbars</span>
                <strong>${result.WorkshopCurrent} A</strong>
            </div>
        </div>
    `;
}

async function getValuesToCalc() {
    let totalNumber = parseFloat(document.getElementById('number').value);
    if (Number.isNaN(totalNumber)) {
        alert("Please fill in the workshop field n");
        return;
    }
    if (totalNumber < 0.0) {
        alert("Negative value for workshop n is not allowed");
        return;
    }

    let workshopNominalCapacity = parseFloat(document.getElementById('nominal_capacity').value);
    if (Number.isNaN(workshopNominalCapacity)) {
        alert("Please fill in n·Pn");
        return;
    }

    let workshopAverageActiveLoad = parseFloat(document.getElementById('average_active_load').value);
    if (Number.isNaN(workshopAverageActiveLoad)) {
        alert("Please fill in n·Pn·Kv");
        return;
    }

    let workshopAverageReactiveLoad = parseFloat(document.getElementById('average_reactive_load').value);
    if (Number.isNaN(workshopAverageReactiveLoad)) {
        alert("Please fill in n·Pn·Kv·tgφ");
        return;
    }

    let totalSquaredPower = parseFloat(document.getElementById('total_squared_power').value);
    if (Number.isNaN(totalSquaredPower)) {
        alert("Please fill in n·Pn²");
        return;
    }

    let loadVoltage = parseFloat(document.getElementById('load_voltage').value);
    if (Number.isNaN(loadVoltage)) {
        alert("Please fill in Un");
        return;
    }

    let name = [];
    let nominalEfficiency = [];
    let loadCowerFactor = [];
    let number = [];
    let nominalCapacity = [];
    let utilizationFactor = [];
    let reactivePowerFactor = [];

    for (let element of document.querySelectorAll('.name')) {
        let buf = element.value;
        if (buf === '') {
            alert("Please fill in equipment name");
            return;
        }
        name.push(buf);
    }

    for (let element of document.querySelectorAll('.nominal_efficiency')) {
        let buf = parseFloat(element.value);
        if (Number.isNaN(buf) || buf < 0.0 || buf > 1.0) {
            alert("Enter a valid efficiency value");
            return;
        }
        nominalEfficiency.push(buf);
    }

    for (let element of document.querySelectorAll('.load_cower_coef')) {
        let buf = parseFloat(element.value);
        if (Number.isNaN(buf) || buf < 0.0 || buf > 1.0) {
            alert("Enter a valid cosφ value");
            return;
        }
        loadCowerFactor.push(buf);
    }

    for (let element of document.querySelectorAll('.number')) {
        let buf = parseInt(element.value);
        if (Number.isNaN(buf) || buf < 0) {
            alert("Enter a valid quantity n");
            return;
        }
        number.push(buf);
    }

    for (let element of document.querySelectorAll('.nominal_capacity')) {
        let buf = parseFloat(element.value);
        if (Number.isNaN(buf) || buf < 0.0) {
            alert("Enter a valid Pn value");
            return;
        }
        nominalCapacity.push(buf);
    }

    for (let element of document.querySelectorAll('.utilization_factor')) {
        let buf = parseFloat(element.value);
        if (Number.isNaN(buf) || buf < 0.0) {
            alert("Enter a valid Kv value");
            return;
        }
        utilizationFactor.push(buf);
    }

    for (let element of document.querySelectorAll('.reactive_power_factor')) {
        let buf = parseFloat(element.value);
        if (Number.isNaN(buf) || buf < 0.0) {
            alert("Enter a valid tgφ value");
            return;
        }
        reactivePowerFactor.push(buf);
    }

    if (name.length === 0) {
        alert('Add at least one equipment item');
        return;
    }

    const data = {
        total_number: parseInt(totalNumber),
        total_nominal_capacity: workshopNominalCapacity,
        average_active_load: workshopAverageActiveLoad,
        average_reactive_load: workshopAverageReactiveLoad,
        total_squared_power: totalSquaredPower,
        load_voltage: loadVoltage,
        name: name,
        nominal_efficiency: nominalEfficiency,
        load_cower_coef: loadCowerFactor,
        number: number,
        nominal_capacity: nominalCapacity,
        utilization_factor: utilizationFactor,
        reactive_power_factor: reactivePowerFactor
    };

    const response = await fetch("/api/workshop-load", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
    });

    const result = await response.json();
    resultsBlock(result, loadVoltage);
}