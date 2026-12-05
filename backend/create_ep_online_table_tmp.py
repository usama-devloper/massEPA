import sqlite3
from pathlib import Path

path = Path(r"m:\mEPA\mEpaAdmin\mass_epa.db")
conn = sqlite3.connect(path)
conn.executescript('''CREATE TABLE IF NOT EXISTS "ep-online" (
    provincie character varying(10),
    id_loc character varying(14),
    pand_id character varying(20),
    vbo_id character varying(20),
    nummer_id character varying(20),
    registratiedatum date,
    opnamedatum date,
    geldigtot date,
    certificaathouder character varying(255),
    soortopname character varying(255),
    status character varying(255),
    berekeningstype character varying(255),
    opbasisvanreferentiegebouw smallint,
    gebouwklasse character varying(2),
    gebouwtype character varying(255),
    gebouwsubtype character varying(255),
    sbicode text,
    projectnaam text,
    projectobject text,
    bouwjaar integer,
    gebruiksoppervlaktethermischezone numeric(7,2),
    compactheid numeric(5,2),
    energieklasse text,
    energieindex numeric(5,2),
    energieindexemgforfaitair numeric(5,2),
    energiebehoefte numeric(7,2),
    primairefossieleenergie numeric(7,2),
    primairefossieleenergieemgforfaitair numeric(7,2),
    aandeelhernieuwbareenergie numeric(4,1),
    aandeelhernieuwbareenergieemgforfaitair numeric(4,1),
    temperatuuroverschrijding numeric(5,2),
    warmtebehoefte numeric(7,2),
    eisenergiebehoefte text,
    eisprimairefossieleenergie text,
    eisaandeelhernieuwbareenergie text,
    eistemperatuuroverschrijding text,
    berekendeco2emissie numeric(8,2),
    berekendeenergieverbruik numeric(9,2)
);''')
conn.commit()
conn.close()
print('Table created successfully')
