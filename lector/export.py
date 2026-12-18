"""Convierte el volcado oficial de Open Prices al formato de entrada del importador."""
import sys
import duckdb
db=duckdb.connect()
db.read_parquet(sys.argv[1]).create_view('prices')
db.execute("""
COPY (
 SELECT id, category_tag AS cat, date, price, price_is_discounted AS discounted, discount_type, price_without_discount AS regular, price_per AS per,
 product_code AS code, product_product_name AS name, product_product_quantity AS qty,
 product_product_quantity_unit AS unit, product_brands AS brand,
 location_id AS loc, location_osm_brand AS brand_loc, location_osm_name AS shop_name, location_osm_tag_value AS kind,
 location_osm_address_city AS city, location_osm_address_postcode AS pc,
 product_image_url AS photo, location_osm_lat AS lat, location_osm_lon AS lon
 FROM prices
 WHERE location_osm_address_country_code='FR' AND currency='EUR'
 AND duplicate_of IS NULL AND (product_source='off' OR type='CATEGORY')
 AND date >= (SELECT max(date) FROM prices WHERE date<=current_date) - INTERVAL 60 DAY
 AND date<=current_date
 ORDER BY date DESC,id DESC
) TO ? (FORMAT JSON, ARRAY false)
""",[sys.argv[2]])
