mkdir -p $1; for i in 1 2 3 4 5 6 7 8; do for f in vehicle_positions trip_updates; do curl -s --max-time 20 -o $1/$f.$i.json https://gtfsrt.renfe.com/$f.json || true; done; sleep 30; done
curl -s -o $1/alerts.json https://gtfsrt.renfe.com/alerts.json || true
