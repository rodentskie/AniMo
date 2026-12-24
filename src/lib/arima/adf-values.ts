// MacKinnon critical values and p-values for the Augmented Dickey-Fuller test, constant-only
// regression ("c"), one series (N = 1). Ported from statsmodels `statsmodels/tsa/adfvalues.py`;
// the constants are copied exactly from that file.
//
// Copyright (C) 2006, Jonathan E. Taylor
// All rights reserved.
//
// Copyright (c) 2006-2008 Scipy Developers.
// All rights reserved.
//
// Copyright (c) 2009-2018 statsmodels Developers.
// All rights reserved.
//
// Redistribution and use in source and binary forms, with or without
// modification, are permitted provided that the following conditions are met:
//
//   a. Redistributions of source code must retain the above copyright notice,
//      this list of conditions and the following disclaimer.
//   b. Redistributions in binary form must reproduce the above copyright
//      notice, this list of conditions and the following disclaimer in the
//      documentation and/or other materials provided with the distribution.
//   c. Neither the name of statsmodels nor the names of its contributors
//      may be used to endorse or promote products derived from this software
//      without specific prior written permission.
//
// THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
// AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
// IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE
// ARE DISCLAIMED. IN NO EVENT SHALL STATSMODELS OR CONTRIBUTORS BE LIABLE FOR
// ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
// DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
// SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
// CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT
// LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY
// OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH
// DAMAGE.

import type { AdfCriticalValues } from "@/types/stationarity";

// MacKinnon (1994): cut-offs of the tau distribution (tau_star_c, tau_min_c, tau_max_c; N = 1).
const TAU_STAR_C = -1.61;
const TAU_MIN_C = -18.83;
const TAU_MAX_C = 2.74;

// MacKinnon (1994) p-value polynomials, ascending powers (tau_c_smallp / tau_c_largep; N = 1),
// with statsmodels' small_scaling [1, 1, 1e-2] and large_scaling [1, 1e-1, 1e-1, 1e-2] applied.
const TAU_C_SMALLP = [2.1659, 1.4412, 3.8269 * 1e-2];
const TAU_C_LARGEP = [1.7339, 9.3202 * 1e-1, -1.2745 * 1e-1, -1.0368 * 1e-2];

// MacKinnon (2010) response surface (tau_c_2010; N = 1): crit = b0 + b1/T + b2/T² + b3/T³.
const TAU_C_2010: Record<keyof AdfCriticalValues, number[]> = {
  "1%": [-3.43035, -6.5393, -16.786, -79.433],
  "5%": [-2.86154, -2.8903, -4.234, -40.04],
  "10%": [-2.56677, -1.5384, -2.809, 0],
};

// Ascending coefficients: c0 + c1·x + c2·x² + …
const polyval = (coefficients: number[], x: number) =>
  coefficients.reduceRight((sum, coefficient) => sum * x + coefficient, 0);

// Complementary error function (Numerical Recipes `erfcc`, fractional error < 1.2e-7).
function erfc(x: number): number {
  const z = Math.abs(x);
  const t = 1 / (1 + 0.5 * z);
  const r =
    t *
    Math.exp(
      -z * z -
        1.26551223 +
        t *
          (1.00002368 +
            t *
              (0.37409196 +
                t *
                  (0.09678418 +
                    t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))),
    );
  return x >= 0 ? r : 2 - r;
}

const normCdf = (x: number) => 0.5 * erfc(-x / Math.SQRT2);

// MacKinnon (1994) approximate p-value for an ADF t-statistic (statsmodels `mackinnonp`).
export function mackinnonP(statistic: number): number {
  if (statistic > TAU_MAX_C) return 1;
  if (statistic < TAU_MIN_C) return 0;
  const coefficients = statistic <= TAU_STAR_C ? TAU_C_SMALLP : TAU_C_LARGEP;
  return normCdf(polyval(coefficients, statistic));
}

// MacKinnon (2010) finite-sample critical values for `nobs` effective observations (statsmodels `mackinnoncrit`).
export function mackinnonCrit(nobs: number): AdfCriticalValues {
  const at = (level: keyof AdfCriticalValues) => polyval(TAU_C_2010[level], 1 / nobs);
  return { "1%": at("1%"), "5%": at("5%"), "10%": at("10%") };
}
