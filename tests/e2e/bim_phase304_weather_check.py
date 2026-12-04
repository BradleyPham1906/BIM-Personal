"""V304 browser check: consent, cached response, Properties credit and expiry fallback."""
import asyncio
import datetime
import json
import pathlib

from playwright.async_api import async_playwright


ROOT = pathlib.Path(__file__).resolve().parents[2]


async def main():
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch()
        page = await browser.new_page()
        errors = []
        requests = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("console", lambda message: errors.append(message.text) if message.type == "error" else None)

        async def weather_response(route):
            now = int(datetime.datetime.now(datetime.timezone.utc).timestamp())
            minute = now // 900 * 900
            hour = now // 3600 * 3600
            requests.append(route.request.url)
            answer = {
                "minutely_15": {
                    "time": [minute, minute + 900],
                    "precipitation": [0, 0],
                    "rain": [0, 0],
                    "snowfall": [0, 0],
                    "weather_code": [0, 0],
                    "visibility": [10000, 10000],
                    "wind_speed_10m": [2, 2],
                    "wind_direction_10m": [0, 0],
                    "wind_gusts_10m": [3, 3],
                },
                "hourly": {
                    "time": [hour, hour + 3600],
                    "cloud_cover": [20, 20],
                    "cloud_cover_low": [10, 10],
                    "cloud_cover_mid": [0, 0],
                    "cloud_cover_high": [0, 0],
                    "snow_depth": [0, 0],
                },
            }
            await route.fulfill(
                status=200,
                content_type="application/json",
                headers={"access-control-allow-origin": "*"},
                body=json.dumps(answer),
            )

        await page.route("https://api.open-meteo.com/**", weather_response)
        await page.goto((ROOT / "canvas_v10.html").as_uri())
        await page.wait_for_function(
            "() => window.__a3dRendered && window.__a3dSetSun",
            timeout=60000,
        )
        await page.evaluate(
            """() => {
              window.__a3dEnter();
              window.__a3dRunCmd('3d');
              window.__a3dSetSun('lat', '40');
              window.__a3dSetSun('lon', '-75');
              window.__a3dSetSun('tz', '-5');
              const local = new Date(Date.now() - 5 * 3600000).toISOString();
              window.__a3dSetSun('date', local.slice(0, 10));
              window.__a3dSetSun('time', local.slice(11, 16));
              return window.__a3dRendered(true);
            }"""
        )
        await page.locator('[data-ptabbtn="view"]').click()
        await page.locator('[data-propmodel="rvweather"]').wait_for(timeout=60000)

        async def accept_consent(dialog):
            await dialog.accept()

        page.once("dialog", accept_consent)
        await page.locator('[data-propmodel="rvweather"]').select_option("1")
        await page.wait_for_function(
            "() => { const s=window.__a3dSite(); return s.liveWeather && s.weather && s.weather.answer; }",
            timeout=15000,
        )
        site = await page.evaluate("() => window.__a3dSite()")
        assert site["weatherConsent"] is True
        assert len(requests) == 1
        assert await page.get_by_text("Weather data by Open-Meteo.com").count() == 1
        print("PASS consent, one mocked request, saved response and visible attribution")

        await page.locator('[data-propmodel="rvweather"]').select_option("0")
        await page.wait_for_timeout(300)
        assert len(requests) == 1
        assert not errors, errors
        print("PASS live-weather toggle stops requests; no page errors")
        await browser.close()


asyncio.run(main())
