-- ========================================================
-- FINTECH ANALYTICS: POWER BI OPTIMIZED VIEWS
-- ========================================================

-- 1. Daily Transaction Trends View
CREATE OR REPLACE VIEW vw_powerbi_daily_trends AS
SELECT 
    DATE(timestamp) as transaction_date,
    COUNT(id) as total_transactions,
    SUM(amount) as total_volume,
    SUM(CASE WHEN is_fraud = TRUE THEN 1 ELSE 0 END) as fraud_count,
    SUM(CASE WHEN is_fraud = TRUE THEN amount ELSE 0 END) as fraud_volume
FROM transactions
GROUP BY DATE(timestamp)
ORDER BY transaction_date DESC;

-- 2. Merchant Performance & Risk Score View
CREATE OR REPLACE VIEW vw_powerbi_merchant_performance AS
SELECT 
    m.id as merchant_id,
    m.name as merchant_name,
    m.category,
    COUNT(t.id) as total_transactions,
    SUM(t.amount) as total_revenue,
    AVG(t.amount) as avg_transaction_value,
    SUM(CASE WHEN t.is_fraud = TRUE THEN 1 ELSE 0 END)::FLOAT / NULLIF(COUNT(t.id), 0) as fraud_rate
FROM merchants m
LEFT JOIN transactions t ON m.id = t.merchant_id
GROUP BY m.id, m.name, m.category;

-- 3. Customer Lifetime Value (CLV) & Cohort Analysis
CREATE OR REPLACE VIEW vw_powerbi_customer_clv AS
SELECT 
    c.id as customer_id,
    c.segment,
    MIN(DATE(t.timestamp)) as first_purchase_date,
    MAX(DATE(t.timestamp)) as last_purchase_date,
    COUNT(t.id) as total_purchases,
    SUM(t.amount) as lifetime_value,
    AVG(t.amount) as average_order_value
FROM customers c
JOIN transactions t ON c.id = t.customer_id
WHERE t.status = 'COMPLETED'
GROUP BY c.id, c.segment;

-- 4. Hourly Heatmap View (For detecting fraud velocity)
CREATE OR REPLACE VIEW vw_powerbi_hourly_heatmap AS
SELECT 
    EXTRACT(DOW FROM timestamp) as day_of_week,
    EXTRACT(HOUR FROM timestamp) as hour_of_day,
    COUNT(id) as transaction_count,
    SUM(CASE WHEN is_fraud = TRUE THEN 1 ELSE 0 END) as fraud_count
FROM transactions
GROUP BY EXTRACT(DOW FROM timestamp), EXTRACT(HOUR FROM timestamp);
