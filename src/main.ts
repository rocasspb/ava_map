import './style.css';
import { MapComponent } from './components/Map';
import * as config from './config';
import { AspectSelector } from './components/AspectSelector';
import { SteepnessSlider } from './components/SteepnessSlider';
import { ElevationSlider } from './components/ElevationSlider';
import { AnalyticsService } from './services/analytics';
import matrixImg from './img/matrix.png';
import { WasmLoader } from './services/WasmLoader';
import { SearchBox } from './components/SearchBox';
import { searchPlaces } from './services/GeocodingService';
import { applyStaticTranslations, getLanguage, getPreference, isPreference, onLanguageChange, setPreference } from './i18n';

const initApp = async () => {
  AnalyticsService.initialize();

  // Verify Wasm loading
  WasmLoader.getInstance()
    .then(() => console.log('WasmLoader initialized in main.ts'))
    .catch(err => console.error('WasmLoader failed in main.ts:', err));

  const mapComponent = new MapComponent('map');

  // i18n: translate the static markup, wire the manual language switch
  applyStaticTranslations();
  const languageFab = document.getElementById('toggle-language');
  const languageMenu = document.getElementById('language-menu');
  if (languageFab && languageMenu) {
    const options = languageMenu.querySelectorAll<HTMLElement>('[data-lang-pref]');
    const markSelected = () => options.forEach(o =>
      o.setAttribute('aria-checked', String(o.dataset.langPref === getPreference())));
    const setMenuOpen = (open: boolean) => {
      languageMenu.classList.toggle('hidden', !open);
      languageFab.setAttribute('aria-expanded', String(open));
    };
    markSelected();

    languageFab.addEventListener('click', (e) => {
      e.stopPropagation();
      setMenuOpen(languageMenu.classList.contains('hidden'));
    });
    options.forEach(o => o.addEventListener('click', () => {
      const pref = o.dataset.langPref;
      if (isPreference(pref)) setPreference(pref);
      markSelected();
      setMenuOpen(false);
    }));
    document.addEventListener('click', (e) => {
      if (!languageMenu.contains(e.target as Node)) setMenuOpen(false);
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenuOpen(false); });
  }
  onLanguageChange(() => {
    applyStaticTranslations();
    // Bulletin text comes from the server in the selected language
    mapComponent.reloadData();
  });

  // Apply UI colors from config
  document.documentElement.style.setProperty('--primary-btn-color', config.UI_COLORS.PRIMARY_BUTTON);
  document.documentElement.style.setProperty('--primary-btn-hover-color', config.UI_COLORS.PRIMARY_BUTTON_HOVER);
  document.documentElement.style.setProperty('--input-text-color', config.UI_COLORS.INPUT_TEXT);
  document.documentElement.style.setProperty('--bg-color', config.UI_COLORS.BACKGROUND);

  try {
    await mapComponent.initMap();

    // UI Controls
    const updateModeUI = (mode: config.VisualizationMode) => {
      // Update Selection State
      document.querySelectorAll('.mode-card').forEach(card => {
        card.classList.remove('selected');
        if ((card as HTMLElement).dataset.mode === mode) {
          card.classList.add('selected');
        }
      });
    };

    const handleModeChange = (mode: config.VisualizationMode) => {
      // Update Map Mode
      if (mode === config.MODES.CUSTOM) {
        customControls?.classList.remove('hidden');
        riskControls?.classList.add('hidden');
        updateCustomMode();
        mapComponent.setMode(config.MODES.CUSTOM);
      } else if (mode === config.MODES.RISK) {
        customControls?.classList.add('hidden');
        riskControls?.classList.remove('hidden');
        mapComponent.setMode(config.MODES.RISK);
      } else if (mode === config.MODES.CLEAN) {
        customControls?.classList.add('hidden');
        riskControls?.classList.add('hidden');
        mapComponent.setMode(config.MODES.CLEAN);
      } else {
        customControls?.classList.add('hidden');
        riskControls?.classList.add('hidden');
        mapComponent.setMode(config.MODES.BULLETIN);
      }

      updateModeUI(mode);
      AnalyticsService.trackEvent('select_mode', { mode });

      // Update mobile toggle icon
      const mobileModeToggle = document.getElementById('mobile-mode-toggle');
      if (mobileModeToggle) {
        const iconSpan = mobileModeToggle.querySelector('span');
        if (iconSpan) {
          let iconName = 'nearby'; // default bulletin
          if (mode === config.MODES.RISK) iconName = 'landscape';
          if (mode === config.MODES.CUSTOM) iconName = 'tune';
          if (mode === config.MODES.CLEAN) iconName = 'visibility_off';
          iconSpan.textContent = iconName;
        }
      }
    };

    // Mode Card Click Handlers
    document.querySelectorAll('.mode-card').forEach(card => {
      card.addEventListener('click', (e) => {
        const target = e.currentTarget as HTMLElement;
        if (target.hasAttribute('disabled')) return;

        const mode = target.dataset.mode as config.VisualizationMode;
        if (Object.values(config.MODES).includes(mode)) {
          handleModeChange(mode);
        }
      });
    });

    const customControls = document.getElementById('custom-controls');
    const riskControls = document.getElementById('risk-controls');
    const riskMatrixImg = document.getElementById('risk-matrix-img') as HTMLImageElement;

    if (riskMatrixImg) {
      riskMatrixImg.src = matrixImg;
    }

    // Initialize Elevation Slider
    const elevationSlider = new ElevationSlider('elevation-slider', 0, 4000); // 0-4000m range
    const steepnessSlider = new SteepnessSlider('steepness-slider', config.DEFAULT_CUSTOM_MIN_SLOPE);


    let aspectSelector: AspectSelector | null = null;
    const aspectContainer = document.getElementById('aspect-circle-container');
    if (aspectContainer) {
      aspectSelector = new AspectSelector('aspect-circle-container');
    }

    const getSelectedAspects = () => {
      return aspectSelector ? aspectSelector.getSelectedAspects() : [];
    };

    const updateCustomMode = () => {
      const { min, max } = elevationSlider.getValues();
      const aspects = getSelectedAspects();
      const minSlope = steepnessSlider.getValue();

      mapComponent.setCustomModeParams(min, max, aspects, minSlope);
    };

    elevationSlider.setOnChange(() => updateCustomMode());
    steepnessSlider.setOnChange(() => updateCustomMode());

    if (aspectSelector) {
      aspectSelector.setOnChange(() => updateCustomMode());
    }

    // Mobile Drawer Logic
    const controlsToggle = document.getElementById('controls-toggle'); // Close button (X)
    const mobileModeToggle = document.getElementById('mobile-mode-toggle'); // Floating button
    const controls = document.getElementById('controls');

    if (controls && mobileModeToggle && controlsToggle) {
      // Open drawer
      mobileModeToggle.addEventListener('click', () => {
        controls.classList.add('open');
      });

      // Close drawer
      controlsToggle.addEventListener('click', () => {
        controls.classList.remove('open');
      });
    }

    // Place search (predictive)
    const searchRoot = document.getElementById('place-search');
    if (searchRoot) {
      new SearchBox(
        searchRoot,
        (query, signal) => {
          const c = mapComponent.getMap()?.getCenter();
          return searchPlaces(query, {
            proximity: c ? [c.lng, c.lat] : undefined,
            language: getLanguage(),
            signal,
          });
        },
        (p) => {
          const m = mapComponent.getMap();
          if (!m) return;
          if (p.bbox) m.fitBounds(p.bbox, { padding: 40, maxZoom: 14 });
          else m.flyTo({ center: [p.lng, p.lat], zoom: 12 });
          AnalyticsService.trackEvent('search_place');
        }
      );
    }

    // 3D/2D Toggle
    const togglePitchBtn = document.getElementById('toggle-pitch');
    if (togglePitchBtn) {
      togglePitchBtn.addEventListener('click', () => {
        const map = mapComponent.getMap();
        if (map) {
          const currentPitch = map.getPitch();
          if (currentPitch < 30) {
            map.easeTo({ pitch: 60 });
            togglePitchBtn.textContent = '2D';
          } else {
            map.easeTo({ pitch: 0 });
            togglePitchBtn.textContent = '3D';
          }
        }
      });
    }

    // Layers Toggle
    const toggleLayersBtn = document.getElementById('toggle-layers');
    if (toggleLayersBtn) {
      toggleLayersBtn.addEventListener('click', () => {
        mapComponent.toggleBaseLayer();
      });
    }

    // Initial tracking
    AnalyticsService.trackEvent('page_view');
    AnalyticsService.trackEvent('select_mode', { mode: config.MODES.BULLETIN });
    updateModeUI(config.MODES.BULLETIN);

    // Zoom-dependent logic
    const map = mapComponent.getMap();
    if (map) {
      let wasLowZoom = map.getZoom() < config.ZOOM_THRESHOLD_MODE_SWITCH;

      const handleZoomChange = () => {
        const zoom = map.getZoom();
        const isLowZoom = zoom < config.ZOOM_THRESHOLD_MODE_SWITCH;
        const modeCards = document.querySelectorAll('.mode-card');

        if (isLowZoom) {
          if (mapComponent.getMode() === config.MODES.BULLETIN) {
            // Ensure UI lock is visual
            modeCards.forEach(card => {
              const mode = (card as HTMLElement).dataset.mode;
              if (mode !== config.MODES.BULLETIN) {
                card.setAttribute('disabled', 'true');
              }
            });
            return
          }
          console.log(`Low Zoom (<${config.ZOOM_THRESHOLD_MODE_SWITCH}): Forcing Bulletin Mode`);

          handleModeChange(config.MODES.BULLETIN);

          modeCards.forEach(card => {
            const mode = (card as HTMLElement).dataset.mode;
            if (mode !== config.MODES.BULLETIN) {
              card.setAttribute('disabled', 'true');
            }
          });

        } else {
          // High Zoom
          // Unlock Controls
          modeCards.forEach(card => {
            card.removeAttribute('disabled');
          });

          // Transition Logic: If coming from low zoom, enable Aspect and Steepness
          if (wasLowZoom) {
            console.log('Transition to High Zoom: Switching to Risk Mode');
            handleModeChange(config.MODES.RISK);
          }
        }
        wasLowZoom = isLowZoom;
      };

      // Run once on init
      handleZoomChange();

      map.on('zoomend', handleZoomChange);
    }

    // Disclaimer Modal
    const disclaimerModal = document.getElementById('disclaimer-modal');
    const acceptBtn = document.getElementById('disclaimer-accept-btn');
    const STORAGE_KEY = 'disclaimer_accepted';

    // Check if disclaimer was already accepted
    if (!localStorage.getItem(STORAGE_KEY)) {
      disclaimerModal?.classList.remove('hidden');
    }

    acceptBtn?.addEventListener('click', () => {
      disclaimerModal?.classList.add('hidden');
      localStorage.setItem(STORAGE_KEY, 'true');
    });

  } catch (error) {
    console.error('Failed to initialize app:', error);
  }
};

initApp();
