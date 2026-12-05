import sqlite3
conn = sqlite3.connect('../mass_epa.db')
cur = conn.cursor()
cur.execute("UPDATE audits SET inspector_id = NULL WHERE id = 'audit-1111-2222-3333'")
conn.commit()
print("Updated!")
