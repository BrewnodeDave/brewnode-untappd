<?php
/**
 * Dashboard markup for the [untappd_stats] shortcode.
 *
 * @var string $src Optional export URL.
 */
defined( 'ABSPATH' ) || exit;
?>
<div id="untappd-stats" data-src="<?php echo esc_attr( $src ); ?>">
  <h1>🍺 Untappd Stats</h1>

  <div id="drop" class="card">
    <p>Drop your Untappd JSON export here, or choose it:</p>
    <input type="file" id="file" accept=".json,application/json">
    <p class="muted">The file is read in your browser only. Nothing is uploaded.</p>
    <details class="muted">
      <summary>How do I get my data?</summary>
      <ol>
        <li>Sign in to <a href="https://untappd.com/" target="_blank" rel="noopener">untappd.com</a> on the web (not the app).</li>
        <li>Open your profile, then your account's <strong>Export Data</strong> option (a feature for Untappd Supporters).</li>
        <li>Choose the <strong>JSON</strong> format and download the file.</li>
        <li>Drop it here, or choose it above.</li>
      </ol>
    </details>
    <p id="error" role="alert" style="color:var(--warn)"></p>
  </div>

  <div id="app" hidden>
    <div class="card controls">
      <label>Period<select id="period"></select></label>
      <label>Month<select id="month"></select></label>
      <label>Can (ml)<input type="number" min="0" id="v-Can" value="440"></label>
      <label>Bottle (ml)<input type="number" min="0" id="v-Bottle" value="330"></label>
      <label>Draft (ml)<input type="number" min="0" id="v-Draft" value="568"></label>
      <label>Cask (ml)<input type="number" min="0" id="v-Cask" value="568"></label>
      <label>Nitro (ml)<input type="number" min="0" id="v-Nitro" value="568"></label>
      <label>Not recorded (ml)<input type="number" min="0" id="v-Unknown" value="440"></label>
      <label>Weekly limit (units)<input type="number" min="0" id="limit" value="14"></label>
      <label>Day starts at (hour)<input type="number" min="0" max="12" id="rollover" value="4"></label>
      <label>Load another file<input type="file" id="file2" accept=".json,application/json"></label>
    </div>
    <p class="muted" id="note"></p>

    <h2>Alcohol consumption</h2>
    <div class="kpis" id="alcohol"></div>
    <div class="card">
      <h2>Units per month</h2>
      <div class="cols" id="monthly"></div>
      <div class="axis muted" id="monthlyAxis"></div>
      <p class="muted">Red months average more than your weekly limit.</p>
    </div>
    <div class="card scroll"><h2>Year by year</h2><table id="years"></table></div>
    <div class="grid">
      <div class="card"><h2>Units by weekday</h2><div id="weekday"></div></div>
      <div class="card"><h2>Check-ins by hour</h2><div id="hour"></div></div>
      <div class="card"><h2>ABV spread</h2><div id="abv"></div></div>
      <div class="card scroll"><h2>Heaviest days</h2><table id="heavy"></table></div>
    </div>

    <h2>Beers</h2>
    <div class="kpis" id="beers"></div>
    <div class="grid">
      <div class="card"><h2>Top breweries</h2><div id="breweries"></div></div>
      <div class="card"><h2>Top style families</h2><div id="styles"></div></div>
      <div class="card"><h2>Brewery countries</h2><div id="countries"></div></div>
      <div class="card"><h2>Top venues</h2><div id="venues"></div></div>
      <div class="card"><h2>Serving types</h2><div id="servings"></div></div>
      <div class="card"><h2>Your ratings</h2><div id="ratings"></div></div>
      <div class="card scroll"><h2>Highest rated</h2><table id="best"></table></div>
      <div class="card scroll"><h2>Most checked in</h2><table id="repeat"></table></div>
      <div class="card scroll"><h2>Strongest</h2><table id="strong"></table></div>
    </div>
  </div>
</div>
