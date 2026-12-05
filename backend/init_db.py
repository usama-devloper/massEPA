import uuid
import os
from datetime import datetime, timedelta
from app.database import Base, engine, SessionLocal
from app import models, auth

def init_db():
    db_path = os.path.join(os.path.dirname(__file__), "mass_epa.db")
    if os.path.exists(db_path):
        print(f"Removing old database at {db_path}...")
        try:
            os.remove(db_path)
        except Exception as e:
            print(f"Could not remove old database: {e}")

    print("Creating database tables...")
    try:
        Base.metadata.drop_all(bind=engine)
    except Exception as e:
        print(f"Could not drop tables: {e}")
    Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    try:
        # Seeding roles
        print("Seeding default roles...")
        default_roles = [
            ("ADMIN", "Admin met rechten om rollen te beheren"),
            ("BACK_OFFICE", "Backoffice medewerker met volledige rechten"),
            ("INSPECTOR", "Inspecteur die opnames uitvoert"),
            ("BID_INTERN", "Interne controleur voor review van opnames"),
            ("CLIENT", "Klant met leesrechten voor eigen opnames")
        ]
        for name, desc in default_roles:
            role = models.Role(name=name, description=desc)
            db.add(role)
        db.commit()

        # Seeding users
        default_email = "bimdev004@gmail.com"
        print(f"Seeding default back office user: {default_email}...")
        admin_user = models.User(
            email=default_email,
            hashed_password=auth.get_password_hash("password123"),
            full_name="BIM Developer",
            phone_number="+3160000000",
            role="ADMIN,BACK_OFFICE,INSPECTOR"
        )
        db.add(admin_user)
        
        inspector_email = "inspector@example.com"
        print("Seeding inspector user...")
        inspector = models.User(
            email=inspector_email,
            hashed_password=auth.get_password_hash("password123"),
            full_name="F. Inspector",
            phone_number="+31611112222",
            role="INSPECTOR"
        )
        db.add(inspector)

        intern_email = "intern@example.com"
        print("Seeding reviewer user...")
        intern = models.User(
            email=intern_email,
            hashed_password=auth.get_password_hash("password123"),
            full_name="B. Checker",
            phone_number="+31633334444",
            role="BID_INTERN"
        )
        db.add(intern)
        db.commit()

        # Seed the 5 original dummy clients
        clients_data = [
            ("Jan Jansen", "j.jansen@example.com", "+31612345601", "Jaagment 1, Almere", "Jansen Milieu Advies", "F. Inspector", "MassEPA B.V."),
            ("Maria de Wit", "m.dewit@example.com", "+31612345602", "Finstraat 1, Almere", "De Wit Energie", "F. Inspector", "EPA-Consult"),
            ("Koen de Boer", "k.deboer@example.com", "+31612345603", "Molenweg 15, Rotterdam", "De Boer Advies", "Piet Adviseur", "MassEPA B.V."),
            ("Piet Bakker", "p.bakker@example.com", "+31612345604", "Zonnelaan 8, Leiden", "Bakker Consulting", "Piet Adviseur", "EPA-Consult"),
            ("Gerrit Hendriks", "g.hendriks@example.com", "+31612345605", "Stationsplein 2, Utrecht", "Hendriks Beheer", "F. Inspector", "MassEPA B.V.")
        ]

        print("Seeding client users and client profiles...")
        seeded_clients = []
        for name, email, phone, addr, company, advisor, cert in clients_data:
            client_user = models.User(
                email=email,
                hashed_password=auth.get_password_hash("password123"),
                full_name=name,
                phone_number=phone,
                role="CLIENT"
            )
            db.add(client_user)
            db.commit()
            db.refresh(client_user)

            client = models.Client(
                user_id=client_user.id,
                full_name=name,
                email=email,
                phone=phone,
                address=addr,
                company_name=company,
                advisor_name=advisor,
                certificaathouder=cert
            )
            db.add(client)
            db.commit()
            db.refresh(client)
            seeded_clients.append(client)

        print("Seeding audits list...")
        # Get relative dates matching original timeline
        now = datetime.utcnow()
        audits_to_seed = [
            # ID, address, city, postcode, status, client, inspector, intern, date, wijk, bouwjaar, pand_id, vbo_id, gbo_t, leidingdoorvoeren, avr
            ("audit-1111-2222-3333", "Jaagment 1", "Almere", "1317JA", "DRAFT", seeded_clients[0], inspector, None, now - timedelta(days=3), "Waterwijk", "1984", "003410000029155", "0034010000010168", "120", "Nee", 2),
            ("audit-2222-3333-4444", "Finstraat 1", "Almere", "1317JC", "REVIEW_REQUESTED", seeded_clients[1], inspector, intern, now - timedelta(days=12), "Waterwijk", "1986", "003410000029156", "0034010000010169", "115", "Ja", 1),
            ("audit-3333-4444-5555", "Molenweg 15", "Rotterdam", "3012 CD", "REJECTED", seeded_clients[2], inspector, intern, now - timedelta(days=25), "Centrum", "1990", "003410000029157", "0034010000010170", "130", "Nee", 3),
            ("audit-4444-5555-6666", "Zonnelaan 8", "Leiden", "2311 AB", "COMPLETED", seeded_clients[3], inspector, None, now - timedelta(days=45), "Merenwijk", "1995", "003410000029158", "0034010000010171", "110", "Nee", 2),
            ("audit-5555-6666-7777", "Stationsplein 2", "Utrecht", "3511 ER", "UNASSIGNED", seeded_clients[4], None, None, now - timedelta(days=110), "Stationgebied", "2000", "003410000029159", "0034010000010172", "150", "Ja", 4)
        ]

        for audit_id, address, city, postcode, status, client, ins, reviewer, ins_date, wijk, bouwjaar, pand_id, vbo_id, gbo_t, leidingdoorvoeren, avr in audits_to_seed:
            audit = models.Audit(
                id=audit_id,
                client_id=client.id,
                inspector_id=ins.id if ins else None,
                bid_intern_id=reviewer.id if reviewer else None,
                status=status,
                inspection_date=ins_date
            )
            db.add(audit)
            db.commit()
            db.refresh(audit)
            
            # Create building details
            bd_kwargs = dict(
                adres=address,
                postcode=postcode,
                plaats=city,
                wijk=wijk,
                gemeent=city,
                bouwfase="Bestaande bouw",
                opname="Basisopname",
                bron="BAG",
                gebouwtype="Woonhuis",
                subtype="Eengezinswoning",
                daktype="Zadeldak",
                gebouwhoogte="8.5" if city == "Almere" else "9.0",
                gbo_ts=f'["{gbo_t}"]',
                leitungdoorvoeren=leidingdoorvoeren,
                aantal_avr=avr,
                renovation_status="Nee" if "2222" not in audit.id else "Ja",
                bouwjaar=bouwjaar,
                pand_id=pand_id,
                vbo_id=vbo_id,
                svb_status="Concept" if status != "COMPLETED" else "Definitief",
                start_floor=0,
                number_of_floors=2,
                basement="Nee",
                crawling_space="Ja",
                floorplan_questions="Tekeningen en plattegronden zijn volledig beschikbaar",
                vloeren_type="Light",
                wanden_type="Light",
                field_flags='{"bouwfase":"critical","adres":"moderate","postcode":"confirmed"}' if "1111" in audit_id else '{}'
            )
            bd = models.BuildingDetails(audit_id=audit.id, **bd_kwargs)
            db.add(bd)
            
            # Master details
            bd_master = models.BuildingDetailsMaster(audit_id=audit.id, **bd_kwargs)
            if "2222" in audit.id:
                bd_master.bouwjaar = "1985"
                bd_master.gebouwhoogte = "8.0"
            db.add(bd_master)

            # Owner details
            bd_owner = models.BuildingDetailsOwner(audit_id=audit.id, **bd_kwargs)
            if "2222" in audit.id:
                bd_owner.gebouwhoogte = None
                bd_owner.renovation_status = "Nee"
            db.add(bd_owner)

            # Inspector details
            bd_inspector = models.BuildingDetailsInspector(audit_id=audit.id, **bd_kwargs)
            db.add(bd_inspector)

            # Intern details
            bd_intern = models.BuildingDetailsIntern(audit_id=audit.id, **bd_kwargs)
            db.add(bd_intern)

            # Backoffice details
            bd_backoffice = models.BuildingDetailsBackoffice(audit_id=audit.id, **bd_kwargs)
            db.add(bd_backoffice)

            # Add mock change logs
            if "2222" in audit.id:
                log_1 = models.BuildingDetailsChangeLog(
                    id=str(uuid.uuid4()),
                    audit_id=audit.id,
                    level="backoffice",
                    field_name="bouwjaar",
                    old_value="1985",
                    new_value="1986",
                    changed_by_user_id=admin_user.id,
                    changed_by_role="BACK_OFFICE",
                    timestamp=datetime.utcnow() - timedelta(hours=2)
                )
                log_2 = models.BuildingDetailsChangeLog(
                    id=str(uuid.uuid4()),
                    audit_id=audit.id,
                    level="owner",
                    field_name="renovation_status",
                    old_value="Ja",
                    new_value="Nee",
                    changed_by_user_id=client.user_id,
                    changed_by_role="CLIENT",
                    timestamp=datetime.utcnow() - timedelta(hours=5)
                )
                db.add_all([log_1, log_2])

            
            # Create installations matching static mock data
            verwarming = models.Verwarming(
                audit_id=audit.id,
                systeem="HR-Combiketel",
                merk_type="Nefit Trendline HRC30",
                specs_bcrg="BCRG 2022.0911",
                type_opwekker="Gasgestookte ketel",
                type_toestel="Individueel",
                distributiemedium="Water",
                water_temp="55°C / 45°C",
                afgiftesysteem="LT Radiatoren + Vloer",
                code="W-01-NEF-T",
                regeling="Weersafhankelijk"
            )
            ventilatie = models.Ventilatie(
                audit_id=audit.id,
                systeem="Mechanische afvoer",
                merk_type="Itho Daalderop CVE-S",
                specs_bcrg="BCRG 2023.0124",
                ventilatiesysteem="Type C.4a",
                subsysteem="Woonhuisventilator",
                luchtdichtheid="Klasse 2",
                ventilatoren="Gelijkstroom",
                type_ventilator="Centrifugaal",
                code="V-01-IDCVE"
            )
            tapwater = models.Tapwater(
                audit_id=audit.id,
                systeem="Gecombineerd met CV",
                merk_type="Nefit Trendline (Interne)",
                specs_bcrg="-",
                type_installatie="Individueel",
                type_opwekker="-",
                type_toestel="-",
                code="TW-01-COMBI",
                afgiftde_keuken="L <= 3m",
                afgifte_keuken="L <= 3m",
                afgifte_badkamer="L <= 1m",
                circulatieleiding="Niet aanwezig",
                dwtw="Niet aanwezig"
            )
            koeling = models.Koeling(
                audit_id=audit.id,
                systeem="Niet aanwezig",
                merk_type="-",
                specs_bcrg="-",
                type_installatie="-",
                expansie="-",
                code="-",
                distributiemedium="-",
                water_temp="-",
                afgiftesysteem="-",
                regeling="-"
            )
            zonnepanelen = models.Zonnepanelen(
                audit_id=audit.id,
                systeem="PV-panelen",
                merk_type="JA Solar Mono",
                specs_bcrg="-",
                aantal="12 stuks",
                hellingshook="35° (Zuid-West)",
                code="PV-01-JASOL",
                opp_per_panelen="1.75 m²",
                wattpiekvermogen="410 Wp / paneel",
                bouwintegratie="Op dakbedekking"
            )
            db.add_all([verwarming, ventilatie, tapwater, koeling, zonnepanelen])
            
            # Create constructies matching static mock data
            c1 = models.Constructie(
                id=f"c1-{audit.id[:8]}",
                audit_id=audit.id,
                type="Deur",
                naam="Buitendeur",
                isolatie="Ja",
                u_waarde="2.00"
            )
            c2 = models.Constructie(
                id=f"c2-{audit.id[:8]}",
                audit_id=audit.id,
                type="Raam",
                naam="K-Vision HR++",
                kozijn="Kunststof",
                glas="HR++",
                merk="K-Vision",
                invoer="Kwaliteitsverklaring",
                u_waarde="1.10",
                g_value="0.46",
                oppervlakte="1.80"
            )
            c3 = models.Constructie(
                id=f"c3-{audit.id[:8]}",
                audit_id=audit.id,
                type="Raam",
                naam="Velux GGL FK06",
                kozijn="Kunststof",
                glas="HR++",
                merk="Velux",
                invoer="Kwaliteitsverklaring",
                u_waarde="1.30",
                g_value="0.46",
                oppervlakte="1.20"
            )
            c4 = models.Constructie(
                id=f"c4-{audit.id[:8]}",
                audit_id=audit.id,
                type="Gevel",
                naam="H2Foam Lite",
                invoer="Kwaliteitsverklaring",
                dikte="60 mm",
                rc="1.56"
            )
            c5 = models.Constructie(
                id=f"c5-{audit.id[:8]}",
                audit_id=audit.id,
                type="Vloer",
                naam="Vloerisolatie",
                invoer="Beslisschema",
                dikte="90",
                rc="2.15"
            )
            c6 = models.Constructie(
                id=f"c6-{audit.id[:8]}",
                audit_id=audit.id,
                type="Dak",
                naam="Platdak PUR/PIR",
                invoer="Beslisschema",
                dak_type="Plat dak",
                dikte="100",
                rc="2.44"
            )
            c7 = models.Constructie(
                id=f"c7-{audit.id[:8]}",
                audit_id=audit.id,
                type="Dak",
                naam="Hellenddak Unidek Reno dekfolie",
                invoer="Kwaliteitsverklaring",
                dak_type="Hellend dak",
                dikte="189",
                rc="6.32"
            )
            db.add_all([c1, c2, c3, c4, c5, c6, c7])
            
            # Create kozijnen linking to Raam constructies
            k1 = models.Kozijn(
                id=f"k1-{audit.id[:8]}",
                audit_id=audit.id,
                gevel="Achtergevel",
                naam="W1",
                width="1.20",
                height="1.50",
                area="1.80",
                constructie_id=c2.id
            )
            k2 = models.Kozijn(
                id=f"k2-{audit.id[:8]}",
                audit_id=audit.id,
                gevel="Voorgevel",
                naam="W2",
                width="0.80",
                height="1.50",
                area="1.20",
                constructie_id=c3.id
            )
            db.add_all([k1, k2])
            
            db.commit()
            
            # Seed Installation Library
            print("Seeding installation library...")
            
            # 1. Verwarming
            verwarming_items = [
                models.VerwarmingLibrary(
                    name="Nefit Trendline HRC30",
                    systeem="HR-Combiketel",
                    merk="Nefit",
                    type="Trendline HRC30",
                    verwarm_specs_bcrg="BCRG 2022.0911",
                    verwarm_type_opwekker="Gasgestookte ketel",
                    verwarm_distributiemedium="Water",
                    verwarm_water_temp="55°C / 45°C",
                    verwarm_afgiftesysteem="LT Radiatoren + Vloer",
                    verwarm_regeling="Weersafhankelijk"
                ),
                models.VerwarmingLibrary(
                    name="Daikin Altherma 3 (Warmtepomp)",
                    systeem="Warmtepomp",
                    merk="Daikin",
                    type="Altherma 3",
                    verwarm_specs_bcrg="BCRG 2023.0488",
                    verwarm_type_opwekker="Lucht-water warmtepomp",
                    verwarm_distributiemedium="Water",
                    verwarm_water_temp="35°C / 30°C",
                    verwarm_afgiftesysteem="Vloerverwarming",
                    verwarm_regeling="Ruimtethermostaat"
                )
            ]
            db.add_all(verwarming_items)

            # 2. Ventilatie
            ventilatie_items = [
                models.VentilatieLibrary(
                    name="Itho Daalderop CVE-S",
                    systeem="Mechanische afvoer",
                    merk="Itho Daalderop",
                    type="CVE-S",
                    vent_specs_bcrg="BCRG 2023.0124",
                    vent_ventilatiesysteem="Type C.4a",
                    vent_subsysteem="Woonhuisventilator",
                    vent_luchtdichtheid="Klasse 2",
                    vent_ventilatoren="Gelijkstroom",
                    vent_type_ventilator="Centrifugaal"
                ),
                models.VentilatieLibrary(
                    name="Zehnder ComfoAir Q350 (WTW)",
                    systeem="Balansventilatie met WTW",
                    merk="Zehnder",
                    type="ComfoAir Q350 (WTW)",
                    vent_specs_bcrg="BCRG 2022.0715",
                    vent_ventilatiesysteem="Type D (Balansventilatie met WTW)",
                    vent_subsysteem="WTW-unit met bypass",
                    vent_luchtdichtheid="Klasse 3",
                    vent_ventilatoren="Gelijkstroom",
                    vent_type_ventilator="Centrifugaal"
                )
            ]
            db.add_all(ventilatie_items)

            # 3. Tapwater
            tapwater_items = [
                models.TapwaterLibrary(
                    name="Nefit Trendline (Interne)",
                    systeem="Gecombineerd met CV",
                    merk="Nefit",
                    type="Trendline (Interne)",
                    tap_specs_bcrg="-",
                    tap_type_installatie="Individueel",
                    tap_type_opwekker="Gasgestookte ketel combi",
                    tap_afgifte_keuken="Ja",
                    tap_afgifte_badkamer="Ja",
                    tap_circulatieleiding="Nee",
                    tap_dwtw="Nee"
                ),
                models.TapwaterLibrary(
                    name="Inventum Spaarpomp (Boiler)",
                    systeem="Warmtepompboiler",
                    merk="Inventum",
                    type="Spaarpomp (Boiler)",
                    tap_specs_bcrg="BCRG 2023.0089",
                    tap_type_installatie="Individueel",
                    tap_type_opwekker="Warmtepompboiler",
                    tap_afgifte_keuken="Ja",
                    tap_afgifte_badkamer="Ja",
                    tap_circulatieleiding="Nee",
                    tap_dwtw="Ja"
                )
            ]
            db.add_all(tapwater_items)

            # 4. Koeling
            koeling_items = [
                models.KoelingLibrary(
                    name="Toshiba Suzumi Plus (Airco)",
                    systeem="Directe expansie (DX)",
                    merk="Toshiba",
                    type="Suzumi Plus (Airco)",
                    koel_specs_bcrg="BCRG 2021.0566",
                    koel_type_installatie="Individueel",
                    koel_expansie="Directe expansie (DX)",
                    koel_distributiemedium="Lucht",
                    koel_water_temp="-",
                    koel_afgiftesysteem="Wandmodel",
                    koel_regeling="Infrarood"
                )
            ]
            db.add_all(koeling_items)

            # 5. Zonnepanelen
            zonnepanelen_items = [
                models.ZonnepanelenLibrary(
                    name="JA Solar Mono",
                    systeem="PV-panelen",
                    merk="JA Solar",
                    type="Mono",
                    zon_specs_bcrg="PV 2022.1105",
                    zon_opp_per_panelen="1.65",
                    zon_wattpiekvermogen="370",
                    zon_bouwintegratie="Matig (In/op dak)"
                )
            ]
            db.add_all(zonnepanelen_items)
            
            db.commit()

            # Recalculate consolidated building details according to priority hierarchy
            from app.routers.audits import rebuild_consolidated_building_details
            rebuild_consolidated_building_details(db, audit.id)

        print("Mock audits list seeded successfully.")

    except Exception as e:
        print(f"Error seeding database: {e}")
        db.rollback()
    finally:
        db.close()
        print("Initialization completed.")

if __name__ == "__main__":
    init_db()
