// src/hooks/useIndiaLocation.js
import { useState, useEffect, useRef } from 'react';
import { fetchStatesByCountry, fetchCitiesByState } from '../utils/locationApi';
import { fetchPincodeByStateAndCity } from '../utils/pincodeService';

/**
 * Shared hook for Indian State -> City dropdowns and automatic Pincode resolution.
 */
export const useIndiaLocation = ({ enabled = true, state = '', city = '', onPincodeFound }) => {
  const [statesList, setStatesList] = useState([]);
  const [citiesList, setCitiesList] = useState([]);
  const [statesLoading, setStatesLoading] = useState(false);
  const [citiesLoading, setCitiesLoading] = useState(false);
  const [pincodeLoading, setPincodeLoading] = useState(false);

  const onPincodeRef = useRef(onPincodeFound);
  onPincodeRef.current = onPincodeFound;

  // Fetch Indian states when registration form is active
  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    setStatesLoading(true);
    fetchStatesByCountry('India')
      .then((list) => {
        if (!cancelled) setStatesList(list);
      })
      .finally(() => {
        if (!cancelled) setStatesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  // Fetch cities when state changes
  useEffect(() => {
    if (!enabled || !state) {
      setCitiesList([]);
      return;
    }
    let cancelled = false;
    setCitiesLoading(true);
    fetchCitiesByState('India', state)
      .then((list) => {
        if (!cancelled) setCitiesList(list);
      })
      .finally(() => {
        if (!cancelled) setCitiesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [enabled, state]);

  // Auto-fetch pincode whenever both state and city are selected
  useEffect(() => {
    if (!enabled || !state || !city) {
      setPincodeLoading(false);
      return;
    }
    let cancelled = false;
    setPincodeLoading(true);
    fetchPincodeByStateAndCity(state, city)
      .then((result) => {
        if (!cancelled && result?.pincode) {
          onPincodeRef.current?.(result.pincode, result);
        }
      })
      .finally(() => {
        if (!cancelled) setPincodeLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [enabled, state, city]);

  return {
    statesList,
    citiesList,
    statesLoading,
    citiesLoading,
    pincodeLoading,
  };
};

export default useIndiaLocation;
