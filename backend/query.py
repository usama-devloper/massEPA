import sqlite3
conn = sqlite3.connect('../mass_epa.db')
cur = conn.cursor()
cur.execute("SELECT adres FROM building_details_inspector WHERE audit_id='audit-1111-2222-3333'")
print(cur.fetchall())
