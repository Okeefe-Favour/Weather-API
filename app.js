"use strict";

const form = document.querySelector(".form");
console.log(form);

const searchInput = document.querySelector(".city-input");
console.log(searchInput);

const searchBtn = document.querySelector(".btn");
console.log(searchBtn);

const cityCont = document.querySelector('[data-field="city"]');
console.log(cityCont);

const tempCont = document.querySelector('[data-field="temp"]');
console.log(tempCont);

const feelsCont = document.querySelector('[data-field="feels-like"]');
console.log(feelsCont);

const humidityCont = document.querySelector('[data-field="humidity"]');
console.log(humidityCont);

const windCont = document.querySelector('[data-field="wind"]');
console.log(windCont);

const precipitationCont = document.querySelector(
  '[ data-field="precipitation"]',
);
console.log(precipitationCont);
const conditionCont = document.querySelector('[data-field="condition"]');
console.log(conditionCont);

const resetBtn = document.querySelector(".reset-btn");
console.log(resetBtn);
// const errorStatus = document.querySelector(".error");
// console.log(errorStatus);

const newDate = document.querySelector(".city-date");
console.log(newDate);
const spinner = document.querySelector(".spinner");
console.log(spinner);

//url:https://api.openweathermap.org/data/2.5/weather?q={city name}&appid={API key}
const APIKEY = "d6930e794dd7b8dbef4b0062970ea960";
//d6930e794dd7b8dbef4b0062970ea960

// Variable to store the active timer so multiple rapid clicks don't glitch the UI
let statusTimeoutId = null;

const getStatusMessage = (type, message) => {
  const errorStatus = document.getElementById("error-status"); // Ensure this matches your element ID
  if (!errorStatus) return;

  // Clear any existing reset timer if a new message comes in quickly
  if (statusTimeoutId) clearTimeout(statusTimeoutId);

  // Reset core visibility classes first
  errorStatus.classList.remove("hidden", "error", "success");

  // Apply corresponding styling states cleanly
  if (type === "error") {
    errorStatus.classList.add("error");
  } else if (type === "success") {
    errorStatus.classList.add("success");
  }

  // Inject text message payload into UI
  errorStatus.textContent = message;

  // Hide message cleanly after exactly 2 seconds using setTimeout (runs only once!)
  statusTimeoutId = setTimeout(() => {
    errorStatus.textContent = "";
    errorStatus.classList.remove("error", "success");
    errorStatus.classList.add("hidden");
  }, 2000);
};

const localTime = (timeZoneInSeconds) => {
  const localDate = new Date();
  const timeUtc = localDate.getTime() + localDate.getTimezoneOffset() * 60000;

  const targetCityTime = timeUtc + timeZoneInSeconds * 1000;
  const targetDateObj = new Date(targetCityTime);

  const options = {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  };
  return targetDateObj.toLocaleString("en-US", options);
};

const getWeatherInfo = async (city) => {
  spinner.classList.remove("hidden");
  try {
    const url = `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${APIKEY}&units=metric`;
    const res = await fetch(url);
    console.log(res);
    const data = await res.json();
    console.log(data);

    if (!res.ok) {
      const { message } = data; //destructing
      throw new Error(`${message}`);
    }
    return data;
  } catch (err) {
    console.error(err);
    console.error(err.message);
  } finally {
    spinner.classList.add("hidden");
  }
};

const dataDisplay = (weatherData) => {
  if (!weatherData) return;

  tempCont.textContent = weatherData.main.temp;
  cityCont.textContent = weatherData.name;
  humidityCont.textContent = weatherData.main.humidity;
  feelsCont.textContent = weatherData.main.feels_like;
  windCont.textContent = weatherData.wind.speed;
  conditionCont.textContent = weatherData.weather[0].description;
  precipitationCont.textContent = weatherData.main.pressure;
  newDate.textContent = localTime(weatherData.timezone);
};

//api.openweathermap.org/data/2.5/forecast/daily?q={city name}&cnt={cnt}&appid={API key}

//`https://open-meteo.com{encodeURIComponent(${cityname})&count=1&language=en&format=json`;

//

const getCoordinates = async (cityname) => {
  try {
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityname)}&count=1&language=en&format=json`;
    const geoRes = await fetch(geoUrl);

    if (!geoRes.ok) throw new Error("Geocoding API network response failed");

    const geoData = await geoRes.json();

    if (!geoData.results || geoData.results.length === 0) {
      throw new Error("City not found");
    }

    // Extract and return target data
    const { latitude, longitude, timezone } = geoData.results[0];
    return { latitude, longitude, timezone };
  } catch (err) {
    console.error("Error in getCoordinates:", err.message);
    throw err;
  }
};

const getDailyForecast = async (latitude, longitude, timezone) => {
  try {
    const getUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&daily=temperature_2m_max,temperature_2m_min,weather_code&hourly=temperature_2m,weather_code&timezone=${encodeURIComponent(timezone)}`;
    const getRes = await fetch(getUrl);

    if (!getRes.ok) {
      throw new Error("Failed to fetch weather forecast from API");
    }

    const getData = await getRes.json();
    console.log(getData);

    // Update the UI with the daily weather array
    updateForecastUI(getData.daily);
    return getData;
  } catch (err) {
    console.error("Error in getDailyForecast:", err.message);
  }
};

function updateForecastUI(dailyData) {
  const totalDaysAvailable = dailyData.time.length;

  const mapWmoToCondition = (code) => {
    if (code === 0) return "sunny";
    if (code >= 1 && code <= 3) return "partly-cloudy";
    if (code >= 45 && code <= 48) return "overcast";
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return "rain";
    if (code >= 71 && code <= 77) return "snow";
    if (code >= 95 && code <= 99) return "storm";
    return "rain"; // Default fallback
  };

  // Loop through your 7 horizontal UI card slots
  for (let i = 0; i < 7; i++) {
    const dayLabel = document.getElementById(`day-${i}`);
    if (!dayLabel) continue;

    const cardContainer = dayLabel.parentElement;

    // Show/hide logic depending on whether Open-Meteo returned data for this index
    if (i >= totalDaysAvailable) {
      cardContainer.classList.add("hidden");
      continue;
    }
    cardContainer.classList.remove("hidden");

    // Dynamic Date Conversion (Open-Meteo outputs "YYYY-MM-DD" strings)
    const date = new Date(dailyData.time[i] + "T00:00:00");
    dayLabel.textContent = date.toLocaleDateString("en-US", {
      weekday: "short",
    });

    // Select UI elements
    const lowSpan = cardContainer.querySelector(
      '[data-field="temp-low"] strong',
    );
    const highSpan = cardContainer.querySelector(
      '[data-field="temp-high"] strong',
    );
    const iconImg = cardContainer.querySelector(".forecast-icon");

    // Directly assign the pre-calculated daily highs and lows
    if (lowSpan)
      lowSpan.textContent = `${Math.round(dailyData.temperature_2m_min[i])}°`;
    if (highSpan)
      highSpan.textContent = `${Math.round(dailyData.temperature_2m_max[i])}°`;

    // Process Weather Condition Icons
    if (iconImg) {
      const wmoCode = dailyData.weather_code[i];
      const condition = mapWmoToCondition(wmoCode);

      iconImg.src = `./assets/images/icon-${condition}.webp`;
      iconImg.alt = condition;

      // Handle missing asset file fallbacks gracefully
      iconImg.onerror = function () {
        this.src = "./assets/images/icon-rain.webp";
        this.onerror = null;
      };
    }
  }
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const cityName = searchInput.value.trim();

  if (!cityName) {
    getStatusMessage("error", "Please enter a valid city name.");
    return;
  }

  const weatherInfo = await getWeatherInfo(cityName);
  dataDisplay(weatherInfo);

  try {
    const coords = await getCoordinates(cityName);
    // 1. Store the API response payload from your forecast function
    const forecastData = await getDailyForecast(
      coords.latitude,
      coords.longitude,
      coords.timezone,
    );
    console.log(forecastData);

    // 2. Check if the raw hourly data exists in the API response
    if (forecastData && forecastData.hourly) {
      // 3. Process the raw data array using your function
      const formattedHourlyList = processHourlyData(forecastData.hourly);
      console.log({ formattedHourlyList });

      // 4. Slice to the first 24 items so your UI layout doesn't overflow
      const next24Hours = formattedHourlyList.slice(0, 24);
      console.log({ next24Hours });

      // 5. Render the processed hourly data items to the DOM
      renderHourlyForecast(next24Hours);
    }
  } catch (error) {
    console.error("Forecast failed:", error.message);
    console.log(error.stack);
  }
});

const displayCont = document.querySelector(".display-time");
const dropdownBtn = document.getElementById("dropdown-btn");
const dropdownMenu = document.getElementById("dropdown-menu");
const selectedDayText = dropdownBtn.querySelector(".selected-day");
console.log(displayCont, dropdownBtn, dropdownMenu, selectedDayText);
const DEFAULT_HOURLY_DATA = [
  {
    time: "-- am",
    temp: "--",
    icon: "./assets/images/icon-partly-cloudy.webp",
  },
  {
    time: "-- pm",
    temp: "--",
    icon: "./assets/images/icon-partly-cloudy.webp",
  },
  {
    time: "-- pm",
    temp: "--",
    icon: "./assets/images/icon-partly-cloudy.webp",
  },
];

const WEATHER_ICONS = {
  // Clear sky
  0: "./assets/images/icon-sunny.webp",

  // Mainly clear, partly cloudy
  1: "./assets/images/icon-partly-cloudy.webp",
  2: "./assets/images/icon-partly-cloudy.webp",

  // Overcast
  3: "./assets/images/icon-overcast.webp",

  // Fog and depositing rime fog
  45: "./assets/images/icon-fog.webp",
  48: "./assets/images/icon-fog.webp",

  // Drizzle / Rain / Heavy Rain (Using overcast/storm assets since rain is not in your list)
  51: "./assets/images/icon-overcast.webp",
  53: "./assets/images/icon-overcast.webp",
  55: "./assets/images/icon-overcast.webp",
  61: "./assets/images/icon-overcast.webp",
  63: "./assets/images/icon-storm.webp",
  65: "./assets/images/icon-storm.webp",

  // Snow / Snow fall / Ice pellets
  71: "./assets/images/icon-snow.webp",
  73: "./assets/images/icon-snow.webp",
  75: "./assets/images/icon-snow.webp",
  85: "./assets/images/icon-snow.webp",
  86: "./assets/images/icon-snow.webp",

  // Thunderstorm
  95: "./assets/images/icon-storm.webp",
  96: "./assets/images/icon-storm.webp",
  99: "./assets/images/icon-storm.webp",
};

function processHourlyData(hourlyData) {
  if (!hourlyData || !hourlyData.time || !hourlyData.temperature_2m) {
    console.error("Missing hourly data structures from API source.");
    return [];
  }

  return hourlyData.time.map((rawTime, index) => {
    const dateObject = new Date(rawTime);
    let hours = dateObject.getHours();
    const ampm = hours >= 12 ? "pm" : "am";

    hours = hours % 12;
    hours = hours ? hours : 12;
    const formattedTime = `${hours} ${ampm}`;
    const tempValue = Math.round(hourlyData.temperature_2m[index]);
    console.log({ tempValue });

    const rawCode = hourlyData.weather_code[index];
    console.log(rawCode);

    // 2. Look up the matching asset icon path, or fall back to your rain icon if missing
    const dynamicIcon =
      WEATHER_ICONS[rawCode] || "./assets/images/icon-rain.webp";

    return {
      time: formattedTime,
      temp: tempValue.toString(),
      icon: dynamicIcon, // No longer hardcoded!
    };
  });
}

function renderHourlyForecast(formattedHourlyList) {
  if (!displayCont) {
    console.error("Target container '.display-time' was not found in the DOM.");
    return;
  }

  displayCont.innerHTML = formattedHourlyList
    .map((each) => {
      return `
        <div class="input-cont">
          <img src="${each.icon}" alt="Weather condition" class="display-icon" />
          <h3 class="display-title">${each.time}</h3>
          <p class="display-subtitle">${each.temp}°C</p>
        </div>
      `;
    })
    .join("");
}
renderHourlyForecast(DEFAULT_HOURLY_DATA);
// 3. Keep all your dropdown and window click event listeners completely intact
// Toggle Menu Open/Close State
dropdownBtn.addEventListener("click", (event) => {
  event.stopPropagation();
  const isOpen = dropdownBtn.getAttribute("aria-expanded") === "true";
  dropdownBtn.setAttribute("aria-expanded", !isOpen);
  dropdownMenu.classList.toggle("open");
});

// Capture selected item and update current display value
dropdownMenu.addEventListener("click", (event) => {
  const targetItem = event.target.closest("li");
  if (!targetItem) return;

  dropdownMenu
    .querySelectorAll("li")
    .forEach((li) => li.removeAttribute("aria-selected"));
  targetItem.setAttribute("aria-selected", "true");

  selectedDayText.textContent = targetItem.textContent;

  dropdownBtn.setAttribute("aria-expanded", "false");
  dropdownMenu.classList.remove("open");
});

// Close active pop menus cleanly if a user dismisses UI focus anywhere else
window.addEventListener("click", () => {
  dropdownBtn.setAttribute("aria-expanded", "false");
  dropdownMenu.classList.remove("open");
});

// Locate your reset button element

if (resetBtn) {
  resetBtn.addEventListener("click", () => {
    // 1. Clear out the search input field cleanly
    if (searchInput) searchInput.value = "";

    // 2. Clear out the dynamic weather timeline container completely
    if (displayCont) {
      renderHourlyForecast(DEFAULT_HOURLY_DATA);
    }

    // 3. Reset the dropdown text component back to its default state
    if (selectedDayText) selectedDayText.textContent = "Select Day";

    // 4. Force reset dropdown accessibility markers to closed states
    if (dropdownBtn && dropdownMenu) {
      dropdownBtn.setAttribute("aria-expanded", "false");
      dropdownMenu.classList.remove("open");
    }

    // 5. Clear and hide status message containers immediately
    const errorStatus = document.getElementById("error-status");
    if (errorStatus) {
      if (statusTimeoutId) clearTimeout(statusTimeoutId); // Stop any active disappearing timer
      errorStatus.textContent = "";
      errorStatus.classList.remove("error", "success");
      errorStatus.classList.add("hidden");
    }
  });
}
