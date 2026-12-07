import { useMemo, useState } from 'react';
import { Country, State, City } from 'country-state-city';

interface LocationFieldsProps {
    disabled: boolean;
}

const countries = Country.getAllCountries().sort(
    (a, b) => a.name.localeCompare(b.name)
);

function LocationFields({ disabled }: LocationFieldsProps) {
    const [countryCode, setCountryCode] = useState('');
    const [stateCode, setStateCode] = useState('');
    const [customRegion, setCustomRegion] = useState('');
    const [cityChoice, setCityChoice] = useState('');
    const [customCity, setCustomCity] = useState('');

    const regions = useMemo(
        () => countryCode
            ? State.getStatesOfCountry(countryCode)
            : [],
        [countryCode]
    );

    const regionName = regions.find(
        (region) => region.isoCode === stateCode
    )?.name ?? customRegion.trim();

    const cities = useMemo(() => {
        if (!countryCode) {
            return [];
        }

        if (regions.length === 0) {
            return City.getCitiesOfCountry(countryCode) ?? [];
        }

        return stateCode
            ? City.getCitiesOfState(countryCode, stateCode) ?? []
            : [];
    }, [countryCode, stateCode, regions.length]);

    const countryName = countries.find(
        (country) => country.isoCode === countryCode
    )?.name ?? '';

    const cityName = (
        cityChoice === '__other__' || cities.length === 0
    ) ? customCity.trim() : cityChoice;

    const location = [
        cityName,
        regionName,
        countryName,
    ].filter(Boolean).join(', ');

    function handleCountryChange(code: string) {
        setCountryCode(code);
        setStateCode('');
        setCustomRegion('');
        setCityChoice('');
        setCustomCity('');
    }

    function handleRegionChange(code: string) {
        setStateCode(code);
        setCityChoice('');
        setCustomCity('');
    }

    return (
        <>
            <input
                type="hidden"
                name="location"
                value={location}
            />

            <div className="auth-field">
                <label htmlFor="country">
                    Country
                </label>

                <select
                    id="country"
                    className="auth-input"
                    value={countryCode}
                    onChange={(event) =>
                        handleCountryChange(event.target.value)
                    }
                    disabled={disabled}
                    required
                >
                    <option value="">
                        Select a country
                    </option>

                    {countries.map((country) => (
                        <option
                            key={country.isoCode}
                            value={country.isoCode}
                        >
                            {country.name}
                        </option>
                    ))}
                </select>
            </div>

            <div className="auth-field">
                <label htmlFor="region">
                    Region / State
                </label>

                {countryCode && regions.length === 0 ? (
                    <input
                        id="region"
                        type="text"
                        className="auth-input"
                        placeholder="Enter your region"
                        value={customRegion}
                        onChange={(event) => {
                            setCustomRegion(event.target.value);
                            setCityChoice('');
                            setCustomCity('');
                        }}
                        maxLength={60}
                        disabled={disabled}
                        required
                    />
                ) : (
                    <select
                        id="region"
                        className="auth-input"
                        value={stateCode}
                        onChange={(event) =>
                            handleRegionChange(event.target.value)
                        }
                        disabled={disabled || !countryCode}
                        required
                    >
                        <option value="">
                            Select a region
                        </option>

                        {regions.map((region) => (
                            <option
                                key={region.isoCode}
                                value={region.isoCode}
                            >
                                {region.name}
                            </option>
                        ))}
                    </select>
                )}
            </div>

            <div className="auth-field">
                <label htmlFor="city">
                    City
                </label>

                {regionName && cities.length === 0 ? (
                    <input
                        id="city"
                        type="text"
                        className="auth-input"
                        placeholder="Enter your city"
                        value={customCity}
                        onChange={(event) =>
                            setCustomCity(event.target.value)
                        }
                        maxLength={60}
                        disabled={disabled}
                        required
                    />
                ) : (
                    <>
                        <select
                            id="city"
                            className="auth-input"
                            value={cityChoice}
                            onChange={(event) => {
                                setCityChoice(event.target.value);
                                setCustomCity('');
                            }}
                            disabled={disabled || !regionName}
                            required
                        >
                            <option value="">
                                Select a city
                            </option>

                            {cities.map((city, index) => (
                                <option
                                    key={`${city.name}-${index}`}
                                    value={city.name}
                                >
                                    {city.name}
                                </option>
                            ))}

                            {cities.length > 0 && (
                                <option value="__other__">
                                    My city isn't listed
                                </option>
                            )}
                        </select>

                        {cityChoice === '__other__' && (
                            <input
                                type="text"
                                className="auth-input"
                                placeholder="Enter your city"
                                value={customCity}
                                onChange={(event) =>
                                    setCustomCity(event.target.value)
                                }
                                maxLength={60}
                                disabled={disabled}
                                required
                            />
                        )}
                    </>
                )}
            </div>
        </>
    );
}

export default LocationFields;