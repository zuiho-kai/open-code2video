import {Config} from '@remotion/cli/config';
import {existsSync} from 'node:fs';

Config.setDotEnvLocation('studio.env');
const browser = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium']
  .find(path => path && existsSync(path));
if (browser) Config.setBrowserExecutable(browser);
