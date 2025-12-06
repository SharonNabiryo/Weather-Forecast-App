import { useState } from "react";
import "./App.css";
import { GoogleMap, InfoWindow, useJsApiLoader } from "@react-google-maps/api";
import Loading from "./Loading.jsx";

const defaultCenter = { lat: 41.6032, lng: -73.0877 };
const mapContainerStyle = { width: "100%", height: "400px" };

async function getWeatherForecast(lat, lon) {
  const pointUrl = `https://api.weather.gov/points/${lat},${lon}`;
  const pointResponse = await fetch(pointUrl);
  if (!pointResponse.ok) {
    throw new Error(`Point request failed: ${pointResponse.status}`);
  }
  const pointData = await pointResponse.json();

  const forecastUrl = pointData.properties.forecast;
  const forecastResponse = await fetch(forecastUrl);
  if (!forecastResponse.ok) {
    throw new Error(`Forecast request failed: ${forecastResponse.status}`);
  }
  const forecastData = await forecastResponse.json();
  return forecastData;
}

function App() {
  const [latitude, setLatitude] = useState("40.7128");
  const [longitude, setLongitude] = useState("-74.0060");
  const [forecastPeriods, setForecastPeriods] = useState([]);
  const [statusMessage, setStatusMessage] = useState(
    "Forecast data will appear below after you click Get Forecast."
  );
  const [clickedPosition, setClickedPosition] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const { isLoaded } = useJsApiLoader({
    id: "google-map-script",
    googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY,
  });

  async function handleGetForecast(event) {
    if (event) event.preventDefault();

    const latNum = parseFloat(latitude);
    const lonNum = parseFloat(longitude);

    if (Number.isNaN(latNum) || Number.isNaN(lonNum)) {
      alert("Please enter valid numeric latitude and longitude first.");
      return;
    }

    try {
      setIsLoading(true);
      setStatusMessage("Loading forecast...");
      const data = await getWeatherForecast(latNum, lonNum);
      const periods = data.properties?.periods ?? [];
      setForecastPeriods(periods.slice(0, 4));
      setStatusMessage("Forecast completed successfully!");
    } catch (error) {
      console.error("Error fetching weather data:", error);
      setForecastPeriods([]);
      setStatusMessage(
        "Could not fetch weather data. Please try again for another location."
      );
    } finally {
      setIsLoading(false);
    }
  }

  //Navigator Geolocation Function
  function handleUseMyLocation() {
    if (!("geolocation" in navigator)) {
      setStatusMessage("Geolocation is not supported by your browser.");
      return;
    }

    setStatusMessage("Detecting your location...");
    setIsLoading(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;

        const latStr = latitude.toFixed(6);
        const lonStr = longitude.toFixed(6);

        setLatitude(latStr);
        setLongitude(lonStr);

        handleGetForecast();
      },
      (error) => {
        console.error("Geolocation error:", error);
        setIsLoading(false);
        setStatusMessage(
          "Could not get your location. Please allow location access or enter coordinates manually."
        );
      }
    );
  }

  function handleMapClick(event) {
    const lat = event.latLng.lat();
    const lng = event.latLng.lng();

    setLatitude(lat.toFixed(6));
    setLongitude(lng.toFixed(6));
    setClickedPosition({ lat, lng });
  }

  return (
    <>
      {isLoaded && (
        <div className="map-wrapper">
          <GoogleMap
            mapContainerClassName="map-container"
            center={defaultCenter}
            zoom={4}
            onClick={handleMapClick}
            options={{
              streetViewControl: false,
              mapTypeControl: true,
              fullscreenControl: true,
            }}
          >
            {clickedPosition && (
              <InfoWindow position={clickedPosition}>
                <div>
                  Lat: {clickedPosition.lat.toFixed(6)}, Lng:{" "}
                  {clickedPosition.lng.toFixed(6)}
                </div>
              </InfoWindow>
            )}
          </GoogleMap>
        </div>
      )}

      <div className="page-wrapper">
        <div className="card">
          <h1>Simple Weather Forecast</h1>

          <section>
            <h2 className="section-title">Enter Coordinates</h2>

            <form className="coords-form" onSubmit={handleGetForecast}>
              <div className="field">
                <label htmlFor="latitude">Latitude</label>
                <input
                  id="latitude"
                  type="text"
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="longitude">Longitude</label>
                <input
                  id="longitude"
                  type="text"
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                />
              </div>

              <button type="submit" className="get-forecast-btn">
                Get Forecast
              </button>

              {/* Geolocation Button  */}
              <button
                type="button"
                className="get-forecast-btn"
                onClick={handleUseMyLocation}
              >
                Use My Location
              </button>
            </form>
          </section>

          <section>
            <h2 className="section-title">FORECAST</h2>

            {isLoading ? (
              <Loading />
            ) : (
              <p className="office-line">{statusMessage}</p>
            )}

            <div className="forecast-grid">
              {forecastPeriods.map((period) => (
                <article key={period.number} className="forecast-day">
                  <h3>{period.name}</h3>
                  <p>
                    <strong>Temperature:</strong> {period.temperature}°
                    {period.temperatureUnit}
                  </p>
                  <p>
                    <strong>Wind:</strong> {period.windSpeed}{" "}
                    {period.windDirection}
                  </p>
                  <p>
                    <strong>Forecast:</strong> {period.shortForecast}
                  </p>
                </article>
              ))}
            </div>

            <div className="link-row">
              <a
                href="https://www.weather.gov"
                target="_blank"
                rel="noreferrer"
              >
                View full forecast on weather.gov
              </a>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}

export default App;
