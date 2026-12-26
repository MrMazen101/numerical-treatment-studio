/**
 * Main Application Controller & Navigation
 */
(function (global) {
  'use strict';

  const NumLab = (global.NumLab = global.NumLab || {});

  function showSection(name) {
    document.querySelectorAll('.section-view').forEach((sec) => {
      sec.classList.toggle('active', sec.id === `section-${name}`);
    });
    document.querySelectorAll('.nav-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.section === name);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  document.addEventListener('DOMContentLoaded', () => {
    NumLab.RootsUI.init();
    NumLab.LinearUI.init();
    NumLab.IntegrationUI.init();
    NumLab.RegressionUI.init();

    document.querySelectorAll('.nav-btn').forEach((btn) => {
      btn.addEventListener('click', () => showSection(btn.dataset.section));
    });
    document.getElementById('brand-home').addEventListener('click', () => showSection('home'));
    document.querySelectorAll('.topic-card').forEach((card) => {
      card.addEventListener('click', () => showSection(card.dataset.goto));
    });
  });
})(window);
