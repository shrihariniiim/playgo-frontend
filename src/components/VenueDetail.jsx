import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import API_BASE_URL from '../config/api';

const VenueDetail = () => {
  const { venueId } = useParams();
  const navigate = useNavigate();
  const [venue, setVenue] = useState(null);
  const [mapCoords, setMapCoords] = useState({ lat: null, lon: null });
  const [mapError, setMapError] = useState("");

  useEffect(() => {
    axios.get(`${API_BASE_URL}/api/locations/get`).then(res => {
      const allVenues = res.data.flatMap(loc =>
        (loc.venues || []).map(v => ({
          ...v,
          location: loc.location,
        }))
      );
      setVenue(allVenues.find(v => v._id === venueId));
    });
  }, [venueId]);

  useEffect(() => {
    if (!venue) return;

    const addressQuery = [venue.address, venue.location].filter(Boolean).join(", ");
    const cityQuery = venue.location || venue.address;

    const doFetch = (q) =>
      fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&limit=1`, {
        headers: {
          "Accept": "application/json",
          "User-Agent": "playgo-app (your-email@example.com)"
        }
      }).then(resp => resp.json());

    const tryResolve = async () => {
      try {
        let data = [];
        if (addressQuery) {
          data = await doFetch(addressQuery);
        }

        if (!data || data.length === 0) {
          if (cityQuery && cityQuery !== addressQuery) {
            data = await doFetch(cityQuery);
          }
        }

        if (data && data.length > 0) {
          setMapCoords({ lat: data[0].lat, lon: data[0].lon });
          setMapError("");
        } else {
          setMapError("Map location not found for this venue.");
        }
      } catch (err) {
        console.error("OSM geocode error", err);
        setMapError("Unable to load map for this venue.");
      }
    };

    tryResolve();
  }, [venue]);

  if (!venue) return <div className="text-center text-xl py-10">Loading...</div>;

  const handleBookNow = () => {
    const user = localStorage.getItem("user");
    if (!user) {
      navigate("/signup");
    } else {
      navigate(`/booking/${venue._id}`, { state: { venue } });
    }
  };

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-100 px-4">
      <div className="bg-white shadow-lg rounded-2xl max-w-2xl w-full p-6">
        {venue.imageUrl && (
          <img
            src={venue.imageUrl}
            alt={venue.name}
            className="rounded-xl w-full h-64 object-cover mb-6"
          />
        )}
        <h2 className="text-3xl font-bold text-gray-800 mb-2">{venue.name}</h2>
        {mapError && <div className="text-red-600 mb-3">{mapError}</div>}
        {mapCoords.lat && mapCoords.lon && (
          <div className="mb-4">
            <iframe
              title="Venue location map"
              width="100%"
              height="300"
              frameBorder="0"
              scrolling="no"
              marginHeight="0"
              marginWidth="0"
              src={`https://www.openstreetmap.org/export/embed.html?bbox=${Number(mapCoords.lon)-0.01}%2C${Number(mapCoords.lat)-0.01}%2C${Number(mapCoords.lon)+0.01}%2C${Number(mapCoords.lat)+0.01}&layer=mapnik&marker=${mapCoords.lat}%2C${mapCoords.lon}`}
              className="rounded-lg mb-4"
            ></iframe>
            <div className="text-sm text-gray-600">
              <a
                href={`https://www.openstreetmap.org/?mlat=${mapCoords.lat}&mlon=${mapCoords.lon}#map=15/${mapCoords.lat}/${mapCoords.lon}`}
                target="_blank"
                rel="noreferrer"
                className="text-blue-600 hover:text-blue-800"
              >
                View on OpenStreetMap
              </a>
            </div>
          </div>
        )}
        <p className="text-gray-600 text-lg mb-1">
          📍 <strong>Location:</strong> {venue.location}
        </p>
        <p className="text-gray-600 text-lg mb-1">
          🏟️ <strong>Address:</strong> {venue.address}
        </p>
        <p className="text-gray-600 text-lg mb-4">
          🏅 <strong>Sport:</strong> {venue.sport}
        </p>
        <button
          onClick={handleBookNow}
          className="mt-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-6 rounded-lg transition duration-200"
        >
          Book Now
        </button>
      </div>
    </div>
  );
};

export default VenueDetail;
