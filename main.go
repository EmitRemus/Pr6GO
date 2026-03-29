package main

import (
	"encoding/json"
	"html/template"
	"log"
	"math"
	"net/http"
)

type PageData struct{}

type CalculationInput struct {
	TotalNumber          int       `json:"total_number"`
	TotalNominalCapacity float64   `json:"total_nominal_capacity"`
	AverageActiveLoad    float64   `json:"average_active_load"`
	AverageReactiveLoad  float64   `json:"average_reactive_load"`
	TotalSquaredPower    float64   `json:"total_squared_power"`
	LoadVoltage          float64   `json:"load_voltage"`
	Name                 []string  `json:"name"`
	NominalEfficiency    []float64 `json:"nominal_efficiency"`
	LoadCowerCoef        []float64 `json:"load_cower_coef"`
	Number               []int     `json:"number"`
	NominalCapacity      []float64 `json:"nominal_capacity"`
	UtilizationFactor    []float64 `json:"utilization_factor"`
	ReactivePowerFactor  []float64 `json:"reactive_power_factor"`
}

type CalculationResults struct {
	GroupUtilizationFactor    float64 `json:"GroupUtilizationFactor"`
	EffectiveNumber           float64 `json:"EffectiveNumber"`
	EPCalculationFactor       float64 `json:"EPCalculationFactor"`
	EstimatedActiveLoad       float64 `json:"EstimatedActiveLoad"`
	EstimatedReactiveLoad     float64 `json:"EstimatedReactiveLoad"`
	GroupFullPower            float64 `json:"GroupFullPower"`
	GroupCurrent              float64 `json:"GroupCurrent"`
	WorkshopUtilizationFactor float64 `json:"WorkshopUtilizationFactor"`
	WorkshopEffectiveNumber   float64 `json:"WorkshopEffectiveNumber"`
	WorkshopCalculationFactor float64 `json:"WorkshopCalculationFactor"`
	EstimatedActiveTyreLoad   float64 `json:"EstimatedActiveTyreLoad"`
	EstimatedReactiveTyreLoad float64 `json:"EstimatedReactiveTyreLoad"`
	WorkshopFullPower         float64 `json:"WorkshopFullPower"`
	WorkshopCurrent           float64 `json:"WorkshopCurrent"`
}

var pageTmpl = template.Must(template.ParseFiles("pages/workshop_load.html"))

func main() {
	http.HandleFunc("/", homeHandler)
	http.HandleFunc("/workshop-load", workshopPageHandler)
	http.HandleFunc("/api/workshop-load", workshopAPIHandler)

	http.Handle("/static/",
		http.StripPrefix("/static/",
			http.FileServer(http.Dir("static")),
		),
	)

	log.Println("Server started at http://localhost:8080")
	log.Fatal(http.ListenAndServe(":8080", nil))
}

func homeHandler(w http.ResponseWriter, r *http.Request) {
	http.Redirect(w, r, "/workshop-load", http.StatusSeeOther)
}

func workshopPageHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	if err := pageTmpl.Execute(w, PageData{}); err != nil {
		http.Error(w, "Template rendering error", http.StatusInternalServerError)
	}
}

func workshopAPIHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	var data CalculationInput
	if err := json.NewDecoder(r.Body).Decode(&data); err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	result := calculatePowerLoad(data)

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(result)
}

func roundToTwo(val float64) float64 {
	return math.Round(val*100) / 100
}

func roundToOne(val float64) float64 {
	return math.Round(val*10) / 10
}

func calculatePowerLoad(data CalculationInput) CalculationResults {
	var generalNominalCapacity []float64

	for i := 0; i < len(data.Number); i++ {
		capacity := calcAllNominalCapacity(data.Number[i], data.NominalCapacity[i])
		generalNominalCapacity = append(generalNominalCapacity, capacity)

		_ = calculatedCurrent(
			capacity,
			data.LoadVoltage,
			data.LoadCowerCoef[i],
			data.NominalEfficiency[i],
		)
	}

	groupUtilizationFactor := roundToTwo(
		calcGroupUtilizationFactor(generalNominalCapacity, data.UtilizationFactor),
	)

	effectiveNumber := roundToTwo(
		calcGroupEffectiveNumber(data.Number, data.NominalCapacity),
	)

	var epCalculationFactor float64
	if groupUtilizationFactor == 0.15 {
		epCalculationFactor = getCalculationFactor(effectiveNumber, groupUtilizationFactor)
	} else {
		epCalculationFactor = getCalculationFactor(effectiveNumber, roundToOne(groupUtilizationFactor))
	}

	estimatedActiveLoad := roundToTwo(
		calcEstimatedActiveLoad(generalNominalCapacity, data.UtilizationFactor, epCalculationFactor),
	)

	estimatedReactiveLoad := roundToTwo(
		calcEstimatedReactiveLoad(
			effectiveNumber,
			generalNominalCapacity,
			data.UtilizationFactor,
			epCalculationFactor,
			data.ReactivePowerFactor,
		),
	)

	groupFullPower := roundToTwo(calcFullPower(estimatedActiveLoad, estimatedReactiveLoad))
	groupCurrent := roundToTwo(calcGroupCurrent(estimatedActiveLoad, data.LoadVoltage))

	workshopUtilizationFactor := roundToTwo(
		calcWorkshopUtilizationFactor(data.TotalNominalCapacity, data.AverageActiveLoad),
	)

	workshopEffectiveNumber := roundToTwo(
		calcWorkshopEffectiveNumber(data.TotalNominalCapacity, data.TotalSquaredPower),
	)

	var workshopCalculationFactor float64
	if workshopUtilizationFactor == 0.15 {
		workshopCalculationFactor = getAllCalculationFactor(workshopEffectiveNumber, workshopUtilizationFactor)
	} else {
		workshopCalculationFactor = getAllCalculationFactor(workshopEffectiveNumber, roundToOne(workshopUtilizationFactor))
	}

	estimatedActiveTyreLoad := roundToTwo(
		calcEstimatedActiveTyreLoad(workshopCalculationFactor, data.AverageActiveLoad),
	)

	estimatedReactiveTyreLoad := roundToTwo(
		calcEstimatedReactiveTyreLoad(workshopCalculationFactor, data.AverageReactiveLoad),
	)

	workshopFullPower := roundToTwo(
		calcTyreFullPower(estimatedActiveTyreLoad, estimatedReactiveTyreLoad),
	)

	workshopCurrent := roundToTwo(
		calcTyreCurrent(estimatedActiveTyreLoad, data.LoadVoltage),
	)

	return CalculationResults{
		GroupUtilizationFactor:    groupUtilizationFactor,
		EffectiveNumber:           effectiveNumber,
		EPCalculationFactor:       epCalculationFactor,
		EstimatedActiveLoad:       estimatedActiveLoad,
		EstimatedReactiveLoad:     estimatedReactiveLoad,
		GroupFullPower:            groupFullPower,
		GroupCurrent:              groupCurrent,
		WorkshopUtilizationFactor: workshopUtilizationFactor,
		WorkshopEffectiveNumber:   workshopEffectiveNumber,
		WorkshopCalculationFactor: workshopCalculationFactor,
		EstimatedActiveTyreLoad:   estimatedActiveTyreLoad,
		EstimatedReactiveTyreLoad: estimatedReactiveTyreLoad,
		WorkshopFullPower:         workshopFullPower,
		WorkshopCurrent:           workshopCurrent,
	}
}
