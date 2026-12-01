import urllib.request
import json

base_url = 'http://127.0.0.1:8000'

def test_api():
    print('Testing live FastAPI server at', base_url)
    
    # 1. Health
    res = urllib.request.urlopen(f'{base_url}/api/v1/health')
    health = json.loads(res.read())
    assert health['status'] == 'healthy' and health['database_status'] == 'connected', 'Health failed'
    print(f"  [PASS] /api/v1/health ({health['app_name']} v{health['version']} - {health['database_status']})")

    # 2. Products
    res = urllib.request.urlopen(f'{base_url}/api/v1/products')
    products = json.loads(res.read())
    assert len(products) >= 6, 'Products list insufficient'
    print(f'  [PASS] /api/v1/products ({len(products)} products)')

    # 3. Trucks
    res = urllib.request.urlopen(f'{base_url}/api/v1/trucks')
    trucks = json.loads(res.read())
    assert len(trucks) >= 4, 'Trucks list insufficient'
    print(f'  [PASS] /api/v1/trucks ({len(trucks)} trucks)')

    # 4. Optimization solve
    payload = json.dumps({
        'truck_snapshot': trucks[0],
        'items': [
            {'product_id': products[0]['id'], 'product_snapshot': products[0], 'requested_qty': 10, 'priority': 1},
            {'product_id': products[1]['id'], 'product_snapshot': products[1], 'requested_qty': 6, 'priority': 2}
        ],
        'objective': 'maximize_payload',
        'allowed_rotations': ['R0'],
        'stacking_strategy': 'vertical_bundle',
        'max_bundle_width_mm': 600
    }).encode('utf-8')

    req = urllib.request.Request(f'{base_url}/api/v1/optimization/solve', data=payload, headers={'Content-Type': 'application/json'})
    res = urllib.request.urlopen(req)
    opt = json.loads(res.read())
    placed = len(opt.get('placements', []))
    mass = opt.get('metrics', {}).get('total_cargo_mass_kg', 0)
    assert placed > 0, 'Optimization placed 0 items'
    print(f'  [PASS] /api/v1/optimization/solve ({placed} items placed, {mass} kg)')

    # 5. Create Session
    session_payload = json.dumps({
        'truck_id': trucks[0]['id'],
        'mode': 'manual',
        'notes': 'End-to-End Test Session',
        'items': opt['placements']
    }).encode('utf-8')
    req = urllib.request.Request(f'{base_url}/api/v1/loading-sessions', data=session_payload, headers={'Content-Type': 'application/json'})
    res = urllib.request.urlopen(req)
    session = json.loads(res.read())
    sess_id = session['id']
    s_num = session['session_number']
    print(f'  [PASS] /api/v1/loading-sessions (Created {s_num})')

    # 6. PDF Report
    res = urllib.request.urlopen(f'{base_url}/api/v1/loading-sessions/{sess_id}/report?format=pdf')
    pdf_bytes = res.read()
    assert pdf_bytes.startswith(b'%PDF'), 'Invalid PDF generated'
    print(f'  [PASS] /api/v1/loading-sessions/{sess_id}/report?format=pdf ({len(pdf_bytes)} bytes)')

    # 7. Excel Report
    res = urllib.request.urlopen(f'{base_url}/api/v1/loading-sessions/{sess_id}/report?format=xlsx')
    xlsx_bytes = res.read()
    assert len(xlsx_bytes) > 1000, 'Invalid XLSX generated'
    print(f'  [PASS] /api/v1/loading-sessions/{sess_id}/report?format=xlsx ({len(xlsx_bytes)} bytes)')

    # 8. CSV Report
    res = urllib.request.urlopen(f'{base_url}/api/v1/loading-sessions/{sess_id}/report?format=csv')
    csv_bytes = res.read()
    assert len(csv_bytes) > 50, 'Invalid CSV generated'
    print(f'  [PASS] /api/v1/loading-sessions/{sess_id}/report?format=csv ({len(csv_bytes)} bytes)')

    print('\nALL 8 BACKEND API ENDPOINTS VERIFIED OPERATIONAL!')

if __name__ == '__main__':
    test_api()
