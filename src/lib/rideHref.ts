/** Google Maps with the way there by public transport, from where she is. */
export const rideHref = ({ lat, lon }: { lat: number; lon: number }) =>
  `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}&travelmode=transit`;
