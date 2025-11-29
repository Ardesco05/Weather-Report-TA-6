const API_KEY = '8ac5c4d57ba6a4b3dfcf622700447b1e';
const BASE_URL = 'https://api.openweathermap.org/data/2.5';

let currentCity = 'Jakarta';
let isCelsius = true;
let favorites = [];
let autoRefreshInterval;

const popularCities = [
    'Jakarta', 'Surabaya', 'Bandung', 'Medan', 'Semarang',
    'Makassar', 'Palembang', 'Tangerang', 'Depok', 'Bekasi',
    'Bandar Lampung', 'Yogyakarta', 'Malang', 'Bogor', 'Batam',
    'London', 'New York', 'Tokyo', 'Singapore', 'Bangkok'
];

const elements = {
    loading: document.getElementById('loading'),
    currentWeather: document.getElementById('currentWeather'),
    forecastSection: document.getElementById('forecastSection'),
    citySearch: document.getElementById('citySearch'),
    searchBtn: document.getElementById('searchBtn'),
    refreshBtn: document.getElementById('refreshBtn'),
    unitToggle: document.getElementById('unitToggle'),
    themeToggle: document.getElementById('themeToggle'),
    addFavoriteBtn: document.getElementById('addFavoriteBtn'),
    suggestions: document.getElementById('suggestions'),
    favorites: document.getElementById('favorites')
};

function init() {
    loadFavorites();
    loadTheme();
    setupEventListeners();
    getWeather(currentCity);
    startAutoRefresh();
}

function setupEventListeners() {
    elements.searchBtn.addEventListener('click', handleSearch);
    elements.citySearch.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleSearch();
    });
    elements.citySearch.addEventListener('input', handleAutocomplete);
    elements.refreshBtn.addEventListener('click', () => getWeather(currentCity));
    elements.unitToggle.addEventListener('click', toggleUnit);
    elements.themeToggle.addEventListener('click', toggleTheme);
    elements.addFavoriteBtn.addEventListener('click', addToFavorites);
    
    document.addEventListener('click', (e) => {
        if (!elements.citySearch.contains(e.target)) {
            elements.suggestions.style.display = 'none';
        }
    });
}

function getWeather(city) {
    showLoading(true);
    
    // Current Weather
    const currentWeatherUrl = `${BASE_URL}/weather?q=${city}&appid=${API_KEY}&units=metric&lang=id`;
    
    const xhr1 = new XMLHttpRequest();
    xhr1.open('GET', currentWeatherUrl, true);
    
    xhr1.onload = function() {
        if (xhr1.status === 200) {
            const data = JSON.parse(xhr1.responseText);
            displayCurrentWeather(data);
            currentCity = city;
            
            // Get 5-day forecast
            getForecast(data.coord.lat, data.coord.lon);
        } else {
            handleError('Kota tidak ditemukan!');
        }
    };
    
    xhr1.onerror = function() {
        handleError('Terjadi kesalahan koneksi!');
    };
    
    xhr1.send();
}

function getForecast(lat, lon) {
    const forecastUrl = `${BASE_URL}/forecast?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric&lang=id`;
    
    const xhr = new XMLHttpRequest();
    xhr.open('GET', forecastUrl, true);
    
    xhr.onload = function() {
        if (xhr.status === 200) {
            const data = JSON.parse(xhr.responseText);
            displayForecast(data);
            showLoading(false);
        }
    };
    
    xhr.onerror = function() {
        showLoading(false);
    };
    
    xhr.send();
}

// Display Functions
function displayCurrentWeather(data) {
    const temp = isCelsius ? data.main.temp : celsiusToFahrenheit(data.main.temp);
    const unit = isCelsius ? '°C' : '°F';
    
    document.getElementById('cityName').textContent = `${data.name}, ${data.sys.country}`;
    document.getElementById('timestamp').textContent = formatDateTime(data.dt);
    document.getElementById('temp').textContent = Math.round(temp);
    document.querySelector('.unit').textContent = unit;
    document.getElementById('description').textContent = capitalizeFirstLetter(data.weather[0].description);
    document.getElementById('weatherIcon').src = `https://openweathermap.org/img/wn/${data.weather[0].icon}@4x.png`;
    document.getElementById('humidity').textContent = `${data.main.humidity}%`;
    document.getElementById('windSpeed').textContent = `${data.wind.speed} m/s`;
    document.getElementById('pressure').textContent = `${data.main.pressure} hPa`;
    document.getElementById('visibility').textContent = `${(data.visibility / 1000).toFixed(1)} km`;
    
    elements.currentWeather.style.display = 'block';
}

function displayForecast(data) {
    const forecastContainer = document.getElementById('forecast');
    forecastContainer.innerHTML = '';
    
    // Get one forecast per day (around 12:00)
    const dailyForecasts = data.list.filter(item => {
        return item.dt_txt.includes('12:00:00');
    }).slice(0, 5);
    
    dailyForecasts.forEach(day => {
        const temp = isCelsius ? day.main.temp : celsiusToFahrenheit(day.main.temp);
        const tempMin = isCelsius ? day.main.temp_min : celsiusToFahrenheit(day.main.temp_min);
        const tempMax = isCelsius ? day.main.temp_max : celsiusToFahrenheit(day.main.temp_max);
        const unit = isCelsius ? '°C' : '°F';
        
        const card = document.createElement('div');
        card.className = 'forecast-card';
        card.innerHTML = `
            <div class="date">${formatDate(day.dt)}</div>
            <img src="https://openweathermap.org/img/wn/${day.weather[0].icon}@2x.png" alt="Weather Icon">
            <div class="temp-range">${Math.round(tempMin)}${unit} - ${Math.round(tempMax)}${unit}</div>
            <div class="description">${capitalizeFirstLetter(day.weather[0].description)}</div>
        `;
        forecastContainer.appendChild(card);
    });
    
    elements.forecastSection.style.display = 'block';
}

// Autocomplete
function handleAutocomplete() {
    const input = elements.citySearch.value.toLowerCase();
    
    if (input.length < 2) {
        elements.suggestions.style.display = 'none';
        return;
    }
    
    const filtered = popularCities.filter(city => 
        city.toLowerCase().includes(input)
    );
    
    if (filtered.length > 0) {
        elements.suggestions.innerHTML = filtered.map(city => 
            `<div class="autocomplete-item" onclick="selectCity('${city}')">${city}</div>`
        ).join('');
        elements.suggestions.style.display = 'block';
    } else {
        elements.suggestions.style.display = 'none';
    }
}

function selectCity(city) {
    elements.citySearch.value = city;
    elements.suggestions.style.display = 'none';
    getWeather(city);
}

// Favorites Management
function loadFavorites() {
    const saved = JSON.parse(localStorage.getItem('weatherFavorites') || '[]');
    favorites = saved;
    renderFavorites();
}

function saveFavorites() {
    localStorage.setItem('weatherFavorites', JSON.stringify(favorites));
}

function addToFavorites() {
    if (!currentCity) {
        alert('Cari kota terlebih dahulu!');
        return;
    }
    
    if (favorites.includes(currentCity)) {
        alert('Kota sudah ada di favorit!');
        return;
    }
    
    favorites.push(currentCity);
    saveFavorites();
    renderFavorites();
}

function removeFromFavorites(city) {
    favorites = favorites.filter(fav => fav !== city);
    saveFavorites();
    renderFavorites();
}

function renderFavorites() {
    if (favorites.length === 0) {
        elements.favorites.innerHTML = '<p style="color: var(--text-secondary); padding: 10px 0;">Belum ada kota favorit</p>';
        return;
    }
    
    elements.favorites.innerHTML = favorites.map(city => `
        <div class="favorite-city" onclick="selectCity('${city}')">
            <i class="fas fa-star"></i>
            <span>${city}</span>
            <span class="remove-favorite" onclick="event.stopPropagation(); removeFromFavorites('${city}')">
                <i class="fas fa-times"></i>
            </span>
        </div>
    `).join('');
}

// Unit Toggle
function toggleUnit() {
    isCelsius = !isCelsius;
    elements.unitToggle.innerHTML = `<i class="fas fa-thermometer-half"></i> ${isCelsius ? '°F' : '°C'}`;
    
    if (currentCity) {
        getWeather(currentCity);
    }
}

function celsiusToFahrenheit(celsius) {
    return (celsius * 9/5) + 32;
}

// Theme Toggle
function toggleTheme() {
    document.body.classList.toggle('dark-theme');
    const isDark = document.body.classList.contains('dark-theme');
    elements.themeToggle.innerHTML = `<i class="fas fa-${isDark ? 'sun' : 'moon'}"></i>`;
    localStorage.setItem('darkTheme', isDark);
}

function loadTheme() {
    const isDark = localStorage.getItem('darkTheme') === 'true';
    if (isDark) {
        document.body.classList.add('dark-theme');
        elements.themeToggle.innerHTML = '<i class="fas fa-sun"></i>';
    }
}

// Auto Refresh
function startAutoRefresh() {
    // Refresh setiap 5 menit
    autoRefreshInterval = setInterval(() => {
        if (currentCity) {
            console.log('Auto-refreshing weather data...');
            getWeather(currentCity);
        }
    }, 5 * 60 * 1000); // 5 menit dalam milidetik
}

// Helper Functions
function handleSearch() {
    const city = elements.citySearch.value.trim();
    if (city) {
        getWeather(city);
    }
}

function showLoading(show) {
    elements.loading.style.display = show ? 'block' : 'none';
    if (!show) {
        elements.currentWeather.style.display = 'block';
        elements.forecastSection.style.display = 'block';
    }
}

function handleError(message) {
    showLoading(false);
    alert(message);
}

function formatDateTime(timestamp) {
    const date = new Date(timestamp * 1000);
    const options = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    };
    return date.toLocaleDateString('id-ID', options);
}

function formatDate(timestamp) {
    const date = new Date(timestamp * 1000);
    const options = { weekday: 'short', month: 'short', day: 'numeric' };
    return date.toLocaleDateString('id-ID', options);
}

function capitalizeFirstLetter(string) {
    return string.charAt(0).toUpperCase() + string.slice(1);
}

// Start Application
init();