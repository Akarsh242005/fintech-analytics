import pandas as pd
import numpy as np
import uuid
from datetime import datetime, timedelta
import random
import os

# Configuration
NUM_RECORDS = int(os.getenv("DATASET_SIZE", 100000))
OUTPUT_DIR = os.path.join(os.path.dirname(__file__), '../../data/raw')
OUTPUT_FILE = os.path.join(OUTPUT_DIR, 'synthetic_transactions.csv')

def generate_data(num_records=NUM_RECORDS):
    print(f"Generating {num_records} synthetic transactions...")
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    
    # Base entities
    customer_ids = [str(uuid.uuid4()) for _ in range(int(num_records * 0.1))]  # 10% unique customers
    merchant_categories = ['Retail', 'Travel', 'Food & Dining', 'Electronics', 'Entertainment', 'Healthcare', 'Utilities']
    
    merchants = []
    for _ in range(int(num_records * 0.02)): # 2% unique merchants
        merchants.append({
            'merchant_id': str(uuid.uuid4()),
            'merchant_name': f"Merchant_{random.randint(1000, 9999)}",
            'category': random.choice(merchant_categories)
        })
    merchant_df = pd.DataFrame(merchants)
    
    # Generate transactions
    start_date = datetime.now() - timedelta(days=90)
    
    timestamps = [start_date + timedelta(seconds=random.randint(0, 90*24*60*60)) for _ in range(num_records)]
    timestamps.sort()
    
    amounts = np.random.lognormal(mean=3.5, sigma=1.2, size=num_records)
    amounts = np.round(amounts, 2)
    
    c_ids = np.random.choice(customer_ids, num_records)
    m_indices = np.random.choice(len(merchants), num_records)
    
    data = []
    for i in range(num_records):
        merchant = merchants[m_indices[i]]
        is_fraud = 1 if (random.random() < 0.015 or amounts[i] > 5000) else 0 # 1.5% fraud rate + high amount rule
        
        data.append({
            'transaction_id': str(uuid.uuid4()),
            'customer_id': c_ids[i],
            'merchant_id': merchant['merchant_id'],
            'merchant_name': merchant['merchant_name'],
            'category': merchant['category'],
            'amount': amounts[i],
            'currency': 'USD',
            'timestamp': timestamps[i].isoformat(),
            'status': 'COMPLETED' if random.random() > 0.02 else 'FAILED',
            'is_fraud': is_fraud
        })
        
    df = pd.DataFrame(data)
    df.to_csv(OUTPUT_FILE, index=False)
    print(f"Successfully generated {num_records} records at {OUTPUT_FILE}")

if __name__ == "__main__":
    generate_data()
