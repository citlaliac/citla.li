import React, { useEffect } from 'react';
import { NavLink, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import IngredientsPage from './IngredientsPage';
import RecipesPage from './RecipesPage';
import RecipeEditPage from './RecipeEditPage';
import RecipeImportPage from './RecipeImportPage';
import WeeklyPlannerPage from './WeeklyPlannerPage';
import ShoppingListPage from './ShoppingListPage';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { useSEO } from '../hooks/useSEO';
import '../styles/meals/Meals.css';

function MealsLayout() {
  const location = useLocation();

  useSEO({
    title: 'Meal planner | citla.li',
    description: 'Personal meal planner, recipes, weekly plans, and shopping lists.',
    canonicalUrl: 'https://citla.li/meals',
  });

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <div className="meals-page">
      <Header />
      <main className="meals-main">
        <header className="meals-header">
          <h1 className="meals-title">Meal planner</h1>
          <p className="meals-tagline">Recipes, weekly plans, and shopping lists</p>
        </header>
        {/* Relative paths: this layout is mounted on /meals/*, and React Router 7
            matches descendant routes against the remaining splat segment. */}
        <Routes>
          <Route index element={<Navigate to="planner" replace />} />
          <Route path="ingredients" element={<IngredientsPage />} />
          <Route path="recipes" element={<RecipesPage />} />
          <Route path="recipes/new" element={<RecipeEditPage />} />
          <Route path="recipes/import" element={<RecipeImportPage />} />
          <Route path="recipes/:id/edit" element={<RecipeEditPage />} />
          <Route path="planner" element={<WeeklyPlannerPage />} />
          <Route path="planner/:planId" element={<WeeklyPlannerPage />} />
          <Route path="shopping" element={<ShoppingListPage />} />
          <Route path="shopping/:planId" element={<ShoppingListPage />} />
        </Routes>
      </main>
      <nav className="meals-bottom-nav" aria-label="Meal planner sections">
        <NavLink to="/meals/ingredients" className="meals-nav-link">
          Ingredients
        </NavLink>
        <NavLink to="/meals/recipes" className="meals-nav-link">
          Recipes
        </NavLink>
        <NavLink to="/meals/planner" className="meals-nav-link">
          Planner
        </NavLink>
        <NavLink to="/meals/shopping" className="meals-nav-link">
          Shop
        </NavLink>
      </nav>
      <Footer />
    </div>
  );
}

export default MealsLayout;
