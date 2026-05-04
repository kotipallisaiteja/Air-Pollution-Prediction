from flask import Flask, render_template, request, jsonify
from datetime import datetime
import random
import os
import requests
import pandas as pd
from sklearn.ensemble import RandomForestRegressor, RandomForestClassifier
from sklearn.preprocessing import LabelEncoder
import json

# Initialize Flask app
# template_folder tells Flask where your HTML files are
app = Flask(__name__, template_folder='Templates', static_folder='static')

# Use absolute path to ensure the file is created in the correct directory
HISTORY_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'history.json')

def load_history():
    if os.path.exists(HISTORY_FILE):
        try:
            with open(HISTORY_FILE, 'r') as f:
                return json.load(f)
        except:
            return []
    return []

def save_history(history):
    with open(HISTORY_FILE, 'w') as f:
        json.dump(history, f)

# Store user prediction history
prediction_history = load_history()

@app.route('/')
@app.route('/index.html')
def home():
    return render_template('home.html')

@app.route('/favicon.ico')
def favicon():
    # Return empty response to silence 404 error in console
    return '', 204

@app.route('/visualizations.html')
def visualizations():
    if df is None:
        return render_template('visualizations.html', error="Dataset not loaded")

    selected_country = request.args.get('country')
    
    # Base data
    filtered_df = df.copy()
    
    # Filter if country selected
    if selected_country and selected_country != 'All':
        filtered_df = df[df['Country'] == selected_country]

    # 1. AQI Category Distribution
    cat_counts = filtered_df['AQI Category'].value_counts().to_dict()

    # 2. Bar Chart Data (Dynamic: Countries or Cities)
    if selected_country and selected_country != 'All':
        bar_chart_data = filtered_df.groupby('City')['AQI Value'].mean().sort_values(ascending=False).head(10).to_dict()
        bar_label = f'Top 10 Polluted Cities in {selected_country}'
    else:
        bar_chart_data = df.groupby('Country')['AQI Value'].mean().sort_values(ascending=False).head(10).to_dict()
        bar_label = 'Top 10 Polluted Countries (Avg AQI)'

    # 3. Global Pollutant Averages
    pollutants = {
        'CO': filtered_df['CO AQI Value'].mean(),
        'Ozone': filtered_df['Ozone AQI Value'].mean(),
        'NO2': filtered_df['NO2 AQI Value'].mean(),
        'PM2.5': filtered_df['PM2.5 AQI Value'].mean()
    }

    # Get list of countries for the dropdown
    all_countries = sorted(df['Country'].unique().tolist())

    return render_template('visualizations.html', 
                           cat_counts=cat_counts, 
                           bar_chart_data=bar_chart_data, 
                           bar_label=bar_label,
                           pollutants=pollutants,
                           all_countries=all_countries,
                           selected_country=selected_country,
                           history=prediction_history)

@app.route('/get_weather')
def get_weather():
    lat = request.args.get('lat')
    lon = request.args.get('lon')
    
    if not lat or not lon:
        return jsonify({'error': 'Latitude and longitude are required'}), 400
        
    try:
        headers = {"User-Agent": "AirQualityPredictionApp/1.0"}

        # Fetch Weather Data (Open-Meteo)
        weather_url = f"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}&current_weather=true"
        weather_res = requests.get(weather_url, headers=headers)
        weather_data = weather_res.json()
        
        # Fetch Air Quality Data (Open-Meteo)
        aqi_url = f"https://air-quality-api.open-meteo.com/v1/air-quality?latitude={lat}&longitude={lon}&current=pm2_5,carbon_monoxide,nitrogen_dioxide,ozone,pm10,sulphur_dioxide,us_aqi"
        aqi_res = requests.get(aqi_url, headers=headers)
        aqi_data = aqi_res.json()
        
        # Calculate AQI Status
        current_data = aqi_data.get('current', {})
        current_aqi = current_data.get('us_aqi')
        aqi_status = "Unknown"
        if current_aqi is not None:
            if current_aqi <= 50: aqi_status = "Good"
            elif current_aqi <= 100: aqi_status = "Moderate"
            elif current_aqi <= 150: aqi_status = "Unhealthy for Sensitive Groups"
            elif current_aqi <= 200: aqi_status = "Unhealthy"
            elif current_aqi <= 300: aqi_status = "Very Unhealthy"
            else: aqi_status = "Hazardous"
        current_data['status'] = aqi_status
        
        # Fetch Location Name (Reverse Geocoding)
        location = "Unknown Location"
        
        # Attempt 1: Open-Meteo
        try:
            geo_url = f"https://geocoding-api.open-meteo.com/v1/reverse?latitude={lat}&longitude={lon}&count=1&language=en&format=json"
            geo_res = requests.get(geo_url, headers=headers, timeout=5)
            if geo_res.status_code == 200:
                geo_data = geo_res.json()
                if 'results' in geo_data and geo_data['results']:
                    res = geo_data['results'][0]
                    city = res.get('name', '')
                    country = res.get('country', '')
                    temp_loc = f"{city}, {country}".strip(', ')
                    if temp_loc: location = temp_loc
        except Exception as e:
            print(f"Open-Meteo Geo Error: {e}")

        # Attempt 2: Nominatim (OpenStreetMap) Fallback
        if location == "Unknown Location":
            try:
                nom_url = f"https://nominatim.openstreetmap.org/reverse?format=json&lat={lat}&lon={lon}"
                nom_res = requests.get(nom_url, headers=headers, timeout=5)
                if nom_res.status_code == 200:
                    nom_data = nom_res.json()
                    address = nom_data.get('address', {})
                    city = address.get('city') or address.get('town') or address.get('village') or address.get('county') or ''
                    country = address.get('country', '')
                    temp_loc = f"{city}, {country}".strip(', ')
                    if temp_loc: location = temp_loc
            except Exception as e:
                print(f"Nominatim Geo Error: {e}")

        return jsonify({
            'weather': weather_data.get('current_weather', {}),
            'air_quality': current_data,
            'location': location
        })
    except Exception as e:
        print(f"Error fetching weather data: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/predict.html')
def predict():
    return render_template('predict.html', countries=countries_list, country_city_map=country_city_map)

@app.route('/health.html')
def health():
    return render_template('health.html')

@app.route('/about.html')
def about():
    return render_template('about.html')

# Global variables for models and encoders
aqi_regressor = None
aqi_classifier = None
le_country = LabelEncoder()
le_city = LabelEncoder()
le_aqi_cat = LabelEncoder()

countries_list = []
cities_list = []
country_city_map = {}
df = None

def load_and_train_models():
    global aqi_regressor, aqi_classifier, countries_list, cities_list, country_city_map, df
    
    # Robust path checking: Look in 'Dataset' folder, then root folder
    base_dir = os.path.dirname(os.path.abspath(__file__))
    dataset_path = os.path.join(base_dir, 'Dataset', 'global air pollution dataset.csv')
    
    if not os.path.exists(dataset_path):
        dataset_path = os.path.join(base_dir, 'global air pollution dataset.csv')

    if not os.path.exists(dataset_path):
        print(f"WARNING: Dataset not found at {dataset_path}. The app will run, but predictions will fail.")
        return

    try:
        df = pd.read_csv(dataset_path)
        df.dropna(inplace=True) # Ensure no missing values crash the training

        # Populate lists for dropdowns
        countries_list = sorted(df['Country'].unique().tolist())
        # Create dictionary mapping country to cities
        country_city_map = df.groupby('Country')['City'].unique().apply(lambda x: sorted(x.tolist())).to_dict()

        # Fit Encoders (using astype(str) to handle potential mixed types)
        df['Country_Code'] = le_country.fit_transform(df['Country'].astype(str))
        df['City_Code'] = le_city.fit_transform(df['City'].astype(str))
        df['AQI_Category_Code'] = le_aqi_cat.fit_transform(df['AQI Category'].astype(str))

        # Define Features and Targets
        feature_cols = ['Country_Code', 'City_Code', 'CO AQI Value', 
                        'Ozone AQI Value', 
                        'NO2 AQI Value', 
                        'PM2.5 AQI Value']

        X = df[feature_cols]
        y_value = df['AQI Value']
        y_category = df['AQI_Category_Code']

        # Train Models
        aqi_regressor = RandomForestRegressor(n_estimators=10, random_state=42)
        aqi_regressor.fit(X, y_value)

        aqi_classifier = RandomForestClassifier(n_estimators=10, random_state=42)
        aqi_classifier.fit(X, y_category)
        print("Models trained successfully.")
    except Exception as e:
        print(f"ERROR loading dataset or training models: {e}")

# Attempt to train on startup
load_and_train_models()

def safe_transform(encoder, value):
    try:
        return encoder.transform([value])[0]
    except (ValueError, TypeError):
        return 0 # Default for unseen labels

@app.route('/result', methods=['POST'])
def result():
    if request.method == 'POST':
        if aqi_regressor is None:
            return "Error: Model is not trained. Please check server logs for dataset errors."
            
        try:
            # Helper to handle Value OR Category input
            def get_input_val(val_name, cat_name):
                val = request.form.get(val_name)
                cat = request.form.get(cat_name)
                
                # If value is provided, use it
                if val and val.strip():
                    return float(val)
                
                # If category is provided, impute a random value within range
                ranges = {
                    'Good': (0, 50),
                    'Moderate': (51, 100),
                    'Unhealthy for Sensitive Groups': (101, 150),
                    'Unhealthy': (151, 200),
                    'Very Unhealthy': (201, 300),
                    'Hazardous': (301, 500)
                }
                if cat in ranges:
                    return random.uniform(*ranges[cat])
                
                return 0.0 # Default if neither provided

            # Extract values
            country_val = request.form.get('country')
            city_val = request.form.get('city')
            co_val = get_input_val('co_val', 'co_cat')
            ozone_val = get_input_val('ozone_val', 'ozone_cat')
            no2_val = get_input_val('no2_val', 'no2_cat')
            pm25_val = get_input_val('pm25_val', 'pm25_cat')

            # Get data from form
            input_data = [
                safe_transform(le_country, country_val),
                safe_transform(le_city, city_val),
                co_val, ozone_val, no2_val, pm25_val
            ]

            # Predict
            predicted_aqi = aqi_regressor.predict([input_data])[0]
            predicted_cat_code = aqi_classifier.predict([input_data])[0]
            predicted_category_name = le_aqi_cat.inverse_transform([predicted_cat_code])[0]

            # Map to visual categories for result.html
            category_map = {'Good': 'good', 'Moderate': 'moderate', 'Unhealthy for Sensitive Groups': 'poor', 'Unhealthy': 'poor', 'Very Unhealthy': 'very_poor', 'Hazardous': 'very_poor'}
            visual_category = category_map.get(predicted_category_name, 'moderate')

            # Save to history
            new_record = {
                'time': datetime.now().strftime("%H:%M"),
                'city': city_val if city_val else "Unknown",
                'aqi': int(predicted_aqi),
                'category': str(predicted_category_name)
            }
            prediction_history.append(new_record)
            save_history(prediction_history)

            return render_template('result.html', aqi=int(predicted_aqi), category=visual_category)
        except Exception as e:
            return f"Error in prediction: {str(e)}"

if __name__ == '__main__':
    app.run(debug=True)
