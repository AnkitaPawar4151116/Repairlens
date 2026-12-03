CATEGORIES = [
    {
        "id": "home_appliance",
        "name": "Home Appliances",
        "devices": [
            "Refrigerator", "Washing Machine", "Air Conditioner", "Microwave Oven",
            "Mixer Grinder", "Dishwasher", "Water Purifier", "Electric Iron",
            "Television", "Other household appliance",
        ],
    },
    {
        "id": "personal_electronics",
        "name": "Personal Electronics",
        "devices": [
            "Smartphone", "Laptop", "Desktop Computer", "Tablet", "Monitor", "Printer",
            "Keyboard", "Mouse", "Headphones", "Other personal electronics",
        ],
    },
    {
        "id": "electronic_component",
        "name": "Electronic Components",
        "devices": [
            "Power Supply", "Circuit Board", "Battery", "Charger", "Adapter",
            "Sensor", "Connector", "Other electronic component",
        ],
    },
    {
        "id": "smart_device",
        "name": "Smart Devices",
        "devices": [
            "Wi-Fi Router", "Smart Camera", "Smart Speaker", "Smartwatch",
            "Smart Home Device", "Other connected device",
        ],
    },
]

# Rough typical lifespans (years) used ONLY as a stated assumption in repair-vs-replace.
TYPICAL_LIFESPAN_YEARS = {
    "Refrigerator": 13, "Washing Machine": 10, "Air Conditioner": 12, "Microwave Oven": 9,
    "Mixer Grinder": 7, "Dishwasher": 10, "Water Purifier": 8, "Electric Iron": 5,
    "Television": 8, "Smartphone": 4, "Laptop": 5, "Desktop Computer": 6, "Tablet": 5,
    "Monitor": 8, "Printer": 6, "Keyboard": 5, "Mouse": 4, "Headphones": 3,
    "Smartwatch": 4, "Wi-Fi Router": 5,
}
DEFAULT_LIFESPAN_YEARS = 8
