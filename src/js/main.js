const API_BASE_URL = "https://nutriplan-api.vercel.app/api";
const navLinks = document.querySelectorAll(".nav-link");
const sidebar = document.getElementById("sidebar");
const sidebarOverlay = document.getElementById("sidebar-overlay");
const sidebarCloseBtn = document.getElementById("sidebar-close-btn");
const headerMenuBtn = document.getElementById("header-menu-btn");
const headerTitle = document.getElementById("header-title");
const sections = document.querySelectorAll(".app-section");
const loader = document.getElementById("app-loading-overlay");
const recipesGrid = document.getElementById("recipes-grid");
const categoriesGrid = document.getElementById("categories-grid");
const searchInput = document.getElementById("search-input");
const recipesCount = document.getElementById("recipes-count");
const mealDetailsSection = document.getElementById("meal-details");
const mealsSection = document.getElementById("meals-home-container");
const backToMealsBtn = document.getElementById("back-to-meals-btn");
const productSearchInput = document.getElementById("product-search-input");
const searchProductBtn = document.getElementById("search-product-btn");
const barcodeInput = document.getElementById("barcode-input");
const lookupBarcodeBtn = document.getElementById("lookup-barcode-btn");
const productsGrid = document.getElementById("products-grid");
const productsCount = document.getElementById("products-count");
let mealsAreasContainer = document.querySelector("#meals-areas");
let currentArea = "All Recipes";
let timer;

window.addEventListener("load", async () => {
  await Promise.all([loadCategories(), getRandomMeals(), displayMealsAreas()]);

  setTimeout(() => {
    if (loader) loader.classList.add("opacity-0", "pointer-events-none");
  }, 800);
}); //

navLinks.forEach((link) => {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    const target = e.target.closest(".nav-link");
    const sectionId = target.dataset.section;

    if (sectionId === "meals") {
      headerTitle.innerText = "Meals & Recipes";
    } else if (sectionId === "scanner") {
      headerTitle.innerText = "Product Scanner";
    } else {
      const linkText = target.querySelector("span")?.innerText;
      if (linkText) {
        headerTitle.innerText = linkText;
      }
    }

    navLinks.forEach((l) =>
      l.classList.remove("bg-emerald-50", "text-emerald-700"),
    );
    target.classList.add("bg-emerald-50", "text-emerald-700");

    sections.forEach((s) => {
      if (s.id === "meal-details") s.classList.add("hidden");
      else s.classList.toggle("hidden", s.dataset.section !== sectionId);
    });
  });
}); //

const sidebarControls = [
  document.getElementById("header-menu-btn"),
  document.getElementById("sidebar-close-btn"),
  document.getElementById("sidebar-overlay"),
]; //

const toggleSidebar = () => {
  const isOpen = sidebar.style.transform === "translateX(0px)";

  sidebar.style.transform = isOpen ? "translateX(-100%)" : "translateX(0)";
  sidebarOverlay.style.display = isOpen ? "none" : "block";
  document.body.style.overflow = isOpen ? "auto" : "hidden";
};
sidebarControls.forEach((el) => el?.addEventListener("click", toggleSidebar));

document.querySelectorAll("#sidebar .nav-link").forEach((link) => {
  link.addEventListener("click", () => {
    if (sidebar.style.transform === "translateX(0px)") {
      toggleSidebar();
    }
  });
}); //

async function getMealsAreas() {
  const response = await fetch(`${API_BASE_URL}/meals/areas`);
  let mealsAreas = [];

  if (response.ok) {
    const data = await response.json();
    for (let area of data.results) {
      mealsAreas.push(area.name);
      if (area.name === "Egyptian") break;
    }
    return mealsAreas;
  }
  return [];
} //

async function displayMealsAreas() {
  const areas = await getMealsAreas();

  let html = `
        <button onclick="getRandomMeals(); updateActiveState(this)" 
            class="area-filter-btn px-4 py-2 bg-emerald-600 text-white rounded-full font-medium text-sm whitespace-nowrap hover:bg-emerald-700 transition-all">
            All Recipes
        </button>
    `;

  areas.forEach((area) => {
    if (area !== "All Recipes") {
      html += `
                <button onclick="window.filterByArea('${area}'); updateActiveState(this)" 
                    class="area-filter-btn px-4 py-2 bg-gray-100 text-gray-700 rounded-full font-medium text-sm whitespace-nowrap hover:bg-gray-200 transition-all">
                    ${area}
                </button>
            `;
    }
  });

  mealsAreasContainer.innerHTML = html;
} //

window.updateActiveState = function (buttonElement) {
  const allAreaButtons = document.querySelectorAll(".area-filter-btn");

  allAreaButtons.forEach((btn) => {
    btn.classList.remove("bg-emerald-600", "text-white");
    btn.classList.add("bg-gray-100", "text-gray-700");
  });

  if (buttonElement) {
    buttonElement.classList.remove("bg-gray-100", "text-gray-700");
    buttonElement.classList.add("bg-emerald-600", "text-white");
  }
}; //

window.filterByArea = async function (area) {
  const recipesGrid = document.getElementById("recipes-grid");
  recipesGrid.innerHTML =
    '<div class="col-span-full text-center py-10 text-gray-400">Loading recipes...</div>';

  const res = await fetch(`${API_BASE_URL}/meals/filter?area=${area}`);
  const data = await res.json();

  if (data.results) {
    displayRecipes(data.results);
  }
};
displayMealsAreas(); //

function normalizeData(item) {
  if (!item) return null;
  return {
    id: item.id || item.idMeal,
    name: item.name || item.strMeal || "No Name",
    image:
      item.image ||
      item.thumbnail ||
      item.strMealThumb ||
      "https://placehold.co/400x300?text=No+Image",
    category: item.category || item.strCategory || "General",
    area: item.area || item.strArea || "Unknown",
    instructions: Array.isArray(item.instructions)
      ? item.instructions
      : item.instructions
        ? [item.instructions]
        : [],
    youtube: item.youtube || item.strYoutube || null,
    ingredients: Array.isArray(item.ingredients) ? item.ingredients : [],
  };
} //

async function loadCategories() {
  const res = await fetch(`${API_BASE_URL}/meals/categories`);
  const data = await res.json();

  const rawData = data.results || [];

  if (rawData.length > 0) {
    let filtered = [];
    for (let cat of rawData) {
      filtered.push(cat);
      if (cat.name === "Vegetarian") break;
    }
    displayCategories(filtered);
  }
} //

function displayCategories(categories) {
  if (!categoriesGrid) return;

  const categoryStyles = {
    Beef: {
      bg: "from-red-50 to-red-100",
      border: "border-red-200",
      iconBg: "bg-red-500",
      icon: "fa-drumstick-bite",
    },
    Chicken: {
      bg: "from-orange-50 to-orange-100",
      border: "border-orange-200",
      iconBg: "bg-orange-500",
      icon: "fa-drumstick-bite",
    },
    Dessert: {
      bg: "from-pink-50 to-pink-100",
      border: "border-pink-200",
      iconBg: "bg-pink-500",
      icon: "fa-cake-candles",
    },
    Lamb: {
      bg: "from-orange-50 to-orange-100",
      border: "border-orange-200",
      iconBg: "bg-orange-500",
      icon: "fa-bone",
    },
    Miscellaneous: {
      bg: "from-gray-50 to-gray-100",
      border: "border-gray-200",
      iconBg: "bg-gray-400",
      icon: "fa-bowl-rice",
    },
    Pasta: {
      bg: "from-yellow-50 to-yellow-100",
      border: "border-yellow-200",
      iconBg: "bg-yellow-500",
      icon: "fa-bowl-food",
    },
    Pork: {
      bg: "from-red-50 to-red-100",
      border: "border-red-200",
      iconBg: "bg-red-500",
      icon: "fa-bacon",
    },
    Seafood: {
      bg: "from-blue-50 to-blue-100",
      border: "border-blue-200",
      iconBg: "bg-blue-500",
      icon: "fa-fish",
    },
    Side: {
      bg: "from-emerald-50 to-emerald-100",
      border: "border-emerald-200",
      iconBg: "bg-emerald-500",
      icon: "fa-plate-wheat",
    },
    Starter: {
      bg: "teal-50 ",
      border: "border-teal-200",
      iconBg: "bg-teal-500",
      icon: "fa-utensils",
    },
    Vegan: {
      bg: "from-green-50 to-green-100",
      border: "border-green-200",
      iconBg: "bg-green-500",
      icon: "fa-leaf",
    },
    Vegetarian: {
      bg: "from-lime-50 to-lime-100",
      border: "border-lime-200",
      iconBg: "bg-lime-500",
      icon: "fa-seedling",
    },
  };

  let html = "";

  categories.forEach((item) => {
    const cat = normalizeData(item);
    const filterName = cat.name;

    const style = categoryStyles[cat.name] || {
      bg: "from-emerald-50 to-teal-50",
      border: "border-emerald-200",
      iconBg: "bg-emerald-500",
      icon: "fa-utensils",
    };

    html += `
            <div onclick="filterByCategory('${filterName}')" 
                 class="category-card bg-gradient-to-br ${style.bg} ${style.border} rounded-2xl p-3 border hover:shadow-md cursor-pointer transition-all group">
                <div class="flex items-center gap-2.5">
                    <div class="text-white w-10 h-10 ${style.iconBg} rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform shadow-sm">
                        <i class="fa-solid ${style.icon} text-sm"></i>
                    </div>
                    <div>
                        <h3 class="text-sm font-bold text-gray-9ٍ00">${cat.name}</h3>
                    </div>
                </div>
            </div>
        `;
  });

  categoriesGrid.innerHTML = html;
} //

window.getRandomMeals = async function () {
  const res = await fetch(`${API_BASE_URL}/meals/random?count=25`);
  const data = await res.json();

  const rawData = data.results || [];

  if (rawData.length > 0) {
    displayRecipes(rawData);
  }
}; //

window.filterByCategory = async function (category) {
  if (!recipesGrid) return;

  recipesGrid.innerHTML =
    '<div class="col-span-full text-center py-10">Loading...</div>';

  const res = await fetch(`${API_BASE_URL}/meals/filter?category=${category}`);
  const data = await res.json();

  const rawData = data.results || [];
  displayRecipes(rawData);
}; //

async function searchMeals(query) {
  if (!recipesGrid) return;

  recipesGrid.innerHTML =
    '<div class="col-span-full text-center py-10">Searching...</div>';

  const res = await fetch(`${API_BASE_URL}/meals/search?q=${query}`);
  const data = await res.json();

  const rawData = data.results || [];
  if (rawData.length > 0) {
    displayRecipes(rawData);
  } else {
    recipesGrid.innerHTML =
      '<div class="col-span-full text-center py-10">No results.</div>';
  }
} //

if (searchInput) {
  searchInput.addEventListener("input", (e) => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const text = e.target.value;
      if (text) {
        searchMeals(text);
      } else {
        getRandomMeals();
      }
    }, 500);
  });
} //

function displayRecipes(meals) {
  if (!recipesGrid) return;
  if (recipesCount) recipesCount.innerHTML = `Showing ${meals.length} recipes`;
  const currentView = localStorage.getItem("recipeView") || "grid";
  let html = "";
  meals.forEach((item) => {
    const meal = normalizeData(item);
    const isList = currentView === "list";
    const description =
      (
        meal.instructions?.[0] ||
        "Explore this delicious recipe to see full cooking instructions and ingredients."
      ).split(".")[0] + ".";

    html += `
             <div class="recipe-card bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-lg transition-all cursor-pointer group"
           onclick="openMealDetails('${meal.id}')">
        <div class="relative h-48 overflow-hidden bg-gray-100">
          <img class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
               src="${meal.image}" alt="${meal.name}" />
          <div class="absolute bottom-3 left-3 flex gap-2">
            <span class="px-2 py-1 bg-white/90 backdrop-blur-sm text-[10px] font-bold rounded-lg text-gray-700 flex items-center gap-1">
              <i class="fa-solid fa-tag text-emerald-600"></i> ${meal.category}
            </span>
            <span class="px-2 py-1 bg-white/90 backdrop-blur-sm text-[10px] font-bold rounded-lg text-gray-700 flex items-center gap-1">
              <i class="fa-solid fa-globe text-xs text-blue-500"></i> ${meal.area}
            </span>
          </div>
        </div>
        <div class="p-4">
          <h3 class="text-base font-bold text-gray-900 mb-1 line-clamp-1">${meal.name}</h3>
          <p class="text-xs text-gray-500 line-clamp-2 mb-3">${description}</p>

          <div class="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
             <div class="flex items-center gap-1.5 text-emerald-600">
                <i class="fa-solid fa-utensils text-xs"></i>
                <span class="text-[10px] font-bold">${meal.category}</span>
             </div>
             <div class="flex items-center gap-1.5 text-blue-600">
                <i class="fa-solid fa-globe text-xs"></i>
                <span class="text-[10px] font-bold">${meal.area}</span>
             </div>
          </div>
        </div>
      </div>
        `;
  });
  recipesGrid.innerHTML = html;
} //

window.openMealDetails = async function (id) {
  const res = await fetch(`${API_BASE_URL}/meals/${id}`);
  const data = await res.json();
  const rawItem = data.result;

  if (rawItem) {
    mealsSection.classList.add("hidden");

    mealDetailsSection.classList.remove("hidden");

    window.scrollTo(0, 0);

    renderMealPageDynamic(rawItem);
  }
}; //

window.backToMeals = function () {
  mealDetailsSection.classList.add("hidden");

  mealsSection.classList.remove("hidden");

  const frame = document.getElementById("details-video");
  if (frame) frame.src = "";
}; //

if (backToMealsBtn) {
  backToMealsBtn.addEventListener("click", () => {
    mealDetailsSection.classList.add("hidden");
    mealsSection.classList.remove("hidden");
  });
} //

function renderMealPageDynamic(item) {
  const meal = normalizeData(item);

  let videoId = "";
  if (meal.youtube) {
    videoId = meal.youtube.split("v=")[1]?.split("&")[0];
  }

  const htmlContent = `
    <div class="max-w-7xl mx-auto">
  <button onclick="backToMeals()"
    class="flex items-center gap-2 text-gray-600 hover:text-emerald-600 font-medium mb-6 transition-colors">
    <i class="fa-solid fa-arrow-left"></i>
    <span>Back to Recipes</span>
  </button>

  <div class="bg-white rounded-2xl shadow-lg overflow-hidden mb-8">
    <div class="relative h-80 md:h-96">
      <img src="${meal.image}" class="w-full h-full object-cover" alt="${meal.name}" />
      <div class="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent"></div>
      <div class="absolute bottom-0 left-0 right-0 p-8">
        <div class="flex items-center gap-3 mb-3">
          <span class="px-3 py-1 bg-emerald-500 text-white text-sm font-semibold rounded-full">${meal.area}</span>
          <span class="px-3 py-1 bg-blue-500 text-white text-sm font-semibold rounded-full">${meal.category}</span>
        </div>
        <h1 class="text-3xl md:text-4xl font-bold text-white mb-2">${meal.name}</h1>
        <div class="flex items-center gap-6 text-white/90">
          <span class="flex items-center gap-2">
            <i class="fa-solid fa-clock"></i>
            <span>30 min</span>
          </span>
          <span class="flex items-center gap-2">
            <i class="fa-solid fa-utensils"></i>
            <span id="hero-servings">4 servings</span>
          </span>
          <span class="flex items-center gap-2">
            <i class="fa-solid fa-fire"></i>
            <span id="hero-calories">Calculating...</span>
          </span>
        </div>
      </div>
    </div>
  </div>

  <div class="flex flex-wrap gap-3 mb-8">
    <button id="log-meal-btn" onclick="window.logMeal('${meal.id}')"
      class="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-all">
      <i class="fa-solid fa-clipboard-list"></i>
      <span>Log This Meal</span>
    </button>
  </div>

  <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
    <div class="lg:col-span-2 space-y-8">
      <div class="bg-white rounded-2xl shadow-lg p-6">
        <h2 class="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
          <i class="fa-solid fa-list-check text-emerald-600"></i> Ingredients
          <span class="text-sm font-normal text-gray-500 ml-auto">${meal.ingredients.length} items</span>
        </h2>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          ${meal.ingredients
            .map(
              (ing) => `
          <div class="flex items-center gap-3 p-3 bg-gray-50 rounded-xl hover:bg-emerald-50 transition-colors">
            <input type="checkbox" class="ingredient-checkbox w-5 h-5 text-emerald-600 rounded border-gray-300" />
            <span class="text-gray-700">
              <span class="font-medium text-gray-900">${ing.measure}</span> ${ing.name}
            </span>
          </div>
          `,
            )
            .join("")}
        </div>
      </div>

      <div class="bg-white rounded-2xl shadow-lg p-6">
        <h2 class="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
          <i class="fa-solid fa-shoe-prints text-emerald-600"></i> Instructions
        </h2>
        <div class="space-y-4">
          ${
            Array.isArray(meal.instructions)
              ? meal.instructions
                  .map(
                    (step, i) => `
          <div class="flex gap-4 p-4 rounded-xl hover:bg-gray-50 transition-colors">
            <div
              class="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold shrink-0">
              ${i + 1}</div>
            <p class="text-gray-700 leading-relaxed pt-2">${step}</p>
          </div>
          `,
                  )
                  .join("")
              : `<p class="text-gray-700 p-4">${meal.instructions}</p>`
          }
        </div>
      </div>

      ${
        videoId
          ? `
      <div class="bg-white rounded-2xl shadow-lg p-6">
        <h2 class="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
          <i class="fa-solid fa-video text-red-500"></i> Video Tutorial
        </h2>
        <div class="relative aspect-video rounded-xl overflow-hidden bg-gray-100">
          <iframe src="https://www.youtube.com/embed/${videoId}" class="absolute inset-0 w-full h-full" frameborder="0"
            allowfullscreen></iframe>
        </div>
      </div>`
          : ""
      }
    </div>

    <div class="space-y-6">
      <!-- Nutrition Facts -->
      <div class="bg-white rounded-2xl shadow-lg p-6 sticky top-24">
        <h2 class="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
          <i class="fa-solid fa-chart-pie text-emerald-600"></i>
          Nutrition Facts
        </h2>
        <div id="nutrition-facts-container">
          <p class="text-sm text-gray-500 mb-4">Per serving</p>

          <div class="text-center py-4 mb-4 bg-linear-to-br from-emerald-50 to-teal-50 rounded-xl">
            <p class="text-sm text-gray-600">Calories per serving</p>
            <p id="calories-val" class="text-4xl font-bold text-emerald-600">---</p>
            <p id="total-calories-val" class="text-xs text-gray-500 mt-1">Total: -- cal</p>
          </div>

          <div class="space-y-4">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-2">
                <div class="w-3 h-3 rounded-full bg-emerald-500"></div>
                <span class="text-gray-700">Protein</span>
              </div>
              <span id="protein-val" class="font-bold text-gray-900">0g</span>
            </div>
            <div class="w-full bg-gray-100 rounded-full h-2">
              <div id="protein-bar" class="bg-emerald-500 h-2 rounded-full transition-all duration-700"
                style="width: 0%"></div>
            </div>

            <div class="flex items-center justify-between">
              <div class="flex items-center gap-2">
                <div class="w-3 h-3 rounded-full bg-blue-500"></div>
                <span class="text-gray-700">Carbs</span>
              </div>
              <span id="carbs-val" class="font-bold text-gray-900">0g</span>
            </div>
            <div class="w-full bg-gray-100 rounded-full h-2">
              <div id="carbs-bar" class="bg-blue-500 h-2 rounded-full transition-all duration-700" style="width: 0%">
              </div>
            </div>

            <div class="flex items-center justify-between">
              <div class="flex items-center gap-2">
                <div class="w-3 h-3 rounded-full bg-purple-500"></div>
                <span class="text-gray-700">Fat</span>
              </div>
              <span id="fat-val" class="font-bold text-gray-900">0g</span>
            </div>
            <div class="w-full bg-gray-100 rounded-full h-2">
              <div id="fat-bar" class="bg-purple-500 h-2 rounded-full transition-all duration-700" style="width: 0%">
              </div>
            </div>

            <div class="flex items-center justify-between">
              <div class="flex items-center gap-2">
                <div class="w-3 h-3 rounded-full bg-orange-500"></div>
                <span class="text-gray-700">Fiber</span>
              </div>
              <span id="fiber-val" class="font-bold text-gray-900">0g</span>
            </div>
            <div class="w-full bg-gray-100 rounded-full h-2">
              <div id="fiber-bar" class="bg-orange-500 h-2 rounded-full transition-all duration-700" style="width: 0%">
              </div>
            </div>

            <div class="flex items-center justify-between">
              <div class="flex items-center gap-2">
                <div class="w-3 h-3 rounded-full bg-pink-500"></div>
                <span class="text-gray-700">Sugar</span>
              </div>
              <span id="sugar-val" class="font-bold text-gray-900">0g</span>
            </div>
            <div class="w-full bg-gray-100 rounded-full h-2">
              <div id="sugar-bar" class="bg-pink-500 h-2 rounded-full transition-all duration-700" style="width: 0%">
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>
</div>
</div>
  `;

  mealDetailsSection.innerHTML = htmlContent;
} //

function updateLiveDate() {
  const dateElement = document.getElementById("foodlog-date");
  if (dateElement) {
    const options = { weekday: "long", month: "short", day: "numeric" };
    dateElement.innerText = new Date().toLocaleDateString("en-US", options);
  }
}
updateLiveDate(); //

async function loadProductCategories() {
  const categoriesContainer = document.getElementById("product-categories");
  if (!categoriesContainer) return;

  const response = await fetch(`${API_BASE_URL}/products/categories`);
  const data = await response.json();

  const categories = data.results || [];
  displayProductCategories(categories);
} //

function displayProductCategories(categories) {
  const categoriesContainer = document.getElementById("product-categories");

  let html = "";
  categories.forEach((cat) => {
    const catName = typeof cat === "string" ? cat : cat.name || "Unknown";

    html += `
        <button onclick="filterByProductCategory('${catName}')"  
        class="flex items-center gap-2 px-5 py-2.5 bg-emerald-500 text-white rounded-xl text-sm font-bold whitespace-nowrap hover:opacity-90 transition-all shadow-sm">
            <i class="fa-solid fa-utensils opacity-70"></i>
            <span>${catName}</span>
        </button>
    `;
  });

  categoriesContainer.innerHTML = html;
}
window.addEventListener("load", loadProductCategories); //

window.filterByProductCategory = async function (category) {
  const productsGrid = document.getElementById("products-grid");
  const productsCount = document.getElementById("products-count");

  productsGrid.innerHTML =
    '<div class="col-span-full text-center py-10 text-gray-500">Loading products...</div>';
  productsCount.innerText = `Searching in ${category}...`;

  const response = await fetch(`${API_BASE_URL}/products/category/${category}`);
  const data = await response.json();

  const products = data.results || [];

  productsCount.innerText = `Found ${products.length} products in ${category}`;

  if (products.length > 0) {
    displayScannerProducts(products);
  } else {
    productsGrid.innerHTML =
      '<div class="col-span-full text-center py-10 text-gray-500">No products found in this category.</div>';
  }
}; //

function displayScannerProducts(products) {
  const productsGrid = document.getElementById("products-grid");

  productsGrid.innerHTML = products
    .map((product) => {
      const energy = product.nutriments?.["energy-kcal_100g"] || 0;
      const protein = product.nutriments?.proteins_100g || 0;
      const carbs = product.nutriments?.carbohydrates_100g || 0;
      const fat = product.nutriments?.fat_100g || 0;
      const sugar = product.nutriments?.sugars_100g || 0;

      const productData = JSON.stringify(product)
        .replace(/'/g, "&apos;")
        .replace(/"/g, "&quot;");

      return `
      <div class="product-card bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-lg transition-all cursor-pointer group"
           data-barcode="${product.barcode || ""}" 
           onclick="openProductDetailedModal('${productData}')">
        
        <div class="relative h-40 bg-gray-100 flex items-center justify-center overflow-hidden">
          <img class="w-full h-full object-contain group-hover:scale-110 transition-transform duration-300"
               src="${product.image || "https://placehold.co/400x300?text=No+Image"}" 
               alt="${product.name}" loading="lazy" />

          ${
            product.nutriscore_grade
              ? `
            <div class="absolute top-2 left-2 bg-green-500 text-white text-xs font-bold px-2 py-1 rounded uppercase shadow-sm">
              Nutri-Score ${product.nutriscore_grade.toUpperCase()}
            </div>
          `
              : ""
          }

          ${
            product.nova_group
              ? `
            <div class="absolute top-2 right-2 bg-orange-500 text-white text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center shadow-sm"
                 title="NOVA ${product.nova_group}">
              ${product.nova_group}
            </div>
          `
              : ""
          }
        </div>

        <div class="p-4">
          <p class="text-xs text-emerald-600 font-semibold mb-1 truncate">
            ${product.brand || "Generic Brand"}
          </p>
          <h3 class="font-bold text-gray-900 mb-2 line-clamp-2 group-hover:text-emerald-600 transition-colors">
            ${product.name}
          </h3>

          <div class="flex items-center gap-3 text-xs text-gray-500 mb-3">
            <span><i class="fa-solid fa-weight-scale mr-1"></i>${product.quantity || "N/A"}</span>
            <span><i class="fa-solid fa-fire mr-1"></i>${Math.round(energy)} kcal/100g</span>
          </div>

          <div class="grid grid-cols-4 gap-1 text-center">
            <div class="bg-emerald-50 rounded p-1.5 border border-emerald-200">
              <p class="text-xs font-bold text-emerald-700">${protein}g</p>
              <p class="text-[10px] text-gray-500">Protein</p>
            </div>
            <div class="bg-blue-50 rounded p-1.5 border border-blue-200">
              <p class="text-xs font-bold text-blue-700">${carbs}g</p>
              <p class="text-[10px] text-gray-500">Carbs</p>
            </div>
            <div class="bg-purple-50 rounded p-1.5 border border-blue-200">
              <p class="text-xs font-bold text-purple-700">${fat}g</p>
              <p class="text-[10px] text-gray-500">Fat</p>
            </div>
            <div class="bg-orange-50 rounded p-1.5 border border-orange-200">
              <p class="text-xs font-bold text-orange-700">${sugar}g</p>
              <p class="text-[10px] text-gray-500">Sugar</p>
            </div>
          </div>
        </div>
      </div>
    `;
    })
    .join("");
}
let loggedItems = [];

window.logMeal = async function (id) {
  const res = await fetch(`${API_BASE_URL}/meals/${id}`);
  const data = await res.json();
  const meal = normalizeData(data.result);

  if (meal) {
    const itemToLog = {
      name: meal.name,
      brand: "Homemade",
      image: meal.image,
      calories: 450,
      protein: 25,
      carbs: 50,
      fat: 15,
      time: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };
    window.addToFoodLog(itemToLog);
  }
};

window.openProductDetailedModal = function (productStr) {
  const product =
    typeof productStr === "string" ? JSON.parse(productStr) : productStr;
  const modal = document.getElementById("product-modal");

  // 1. استخراج البيانات الأساسية بذكاء
  const { nutriments = {} } = product;
  const name = product.name || product.product_name || "Unknown Product";
  const brand = product.brand || product.brands || "Generic Brand";
  const image =
    product.image || product.image_url || "https://placehold.co/200";
  const calories = Math.round(
    nutriments["energy-kcal_100g"] || nutriments["energy-kcal"] || 0,
  );

  // 2. تعبئة الواجهة مباشرة
  modal.classList.remove("hidden");
  document.body.style.overflow = "hidden";

  document.getElementById("modal-product-name").innerText = name;
  document.getElementById("modal-product-brand").innerText = brand;
  document.getElementById("modal-product-img").src = image;
  document.getElementById("modal-calories").innerText = calories;
  document.getElementById("modal-ingredients").innerText =
    product.ingredients_text || "No ingredients available.";

  updateModalNutriments(nutriments);

  // 3. منطق زر الإضافة (Log) بشكل مبسط
  document.getElementById("modal-log-btn").onclick = () => {
    window.addToFoodLog({
      name,
      brand,
      image,
      calories,
      protein: parseFloat(nutriments.proteins_100g || 0),
      carbs: parseFloat(nutriments.carbohydrates_100g || 0),
      fat: parseFloat(nutriments.fat_100g || 0),
      time: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    });

    window.closeProductModal();
  };
};

function updateModalNutriments(nutriments) {
  const grid = document.getElementById("modal-nutriments-grid");
  if (!grid) return;

  const items = [
    {
      label: "Protein",
      val: nutriments?.proteins_100g || 0,
      color: "text-emerald-600",
      bg: "bg-emerald-50",
    },
    {
      label: "Carbs",
      val: nutriments?.carbohydrates_100g || 0,
      color: "text-blue-600",
      bg: "bg-blue-50",
    },
    {
      label: "Fat",
      val: nutriments?.fat_100g || 0,
      color: "text-purple-600",
      bg: "bg-purple-50",
    },
    {
      label: "Sugar",
      val: nutriments?.sugars_100g || 0,
      color: "text-orange-600",
      bg: "bg-orange-50",
    },
    {
      label: "Fiber",
      val: nutriments?.fiber_100g || 0,
      color: "text-indigo-600",
      bg: "bg-indigo-50",
    },
    {
      label: "Salt",
      val: nutriments?.salt_100g || 0,
      color: "text-gray-600",
      bg: "bg-gray-100",
    },
  ];

  grid.innerHTML = items
    .map(
      (n) => `
        <div class="${n.bg} p-3 rounded-xl text-center border border-gray-100">
            <p class="text-sm font-bold ${n.color}">${n.val}g</p>
            <p class="text-[10px] text-gray-500 uppercase font-semibold">${n.label}</p>
        </div>
    `,
    )
    .join("");
}

window.closeProductModal = function () {
  document.getElementById("product-modal").classList.add("hidden");
};

window.addToFoodLog = function (item) {
  loggedItems.push(item);
  renderFoodLog();
}; //

function renderFoodLog() {
  const listContainer = document.getElementById("logged-items-list");
  if (!listContainer || loggedItems.length === 0) return;

  listContainer.innerHTML = loggedItems
    .map(
      (item, index) => `
        <div class="flex items-center gap-4 bg-white p-4 rounded-2xl border border-gray-100 shadow-sm mb-3">
            <div class="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center shrink-0">
                <i class="fa-solid fa-box text-blue-500 text-xl"></i>
            </div>
            <div class="flex-1">
                <div class="flex items-center gap-2">
                    <h4 class="font-bold text-gray-900">${item.name}</h4>
                </div>
                <p class="text-xs text-gray-500">
                    <span class="text-emerald-600 font-bold">${item.brand}</span> • Product • ${item.time}
                </p>
            </div>
            <div class="flex items-center gap-4">
                <div class="text-right">
                    <p class="text-lg font-black text-gray-900">${item.calories}</p>
                    <p class="text-[10px] text-gray-400 uppercase font-bold tracking-tighter">kcal</p>
                </div>
                <div class="flex gap-1">
                    <span class="bg-blue-50 text-blue-600 text-[10px] font-bold px-2 py-1 rounded-md">${item.protein}g P</span>
                    <span class="bg-amber-50 text-amber-600 text-[10px] font-bold px-2 py-1 rounded-md">${item.carbs}g C</span>
                    <span class="bg-purple-50 text-purple-600 text-[10px] font-bold px-2 py-1 rounded-md">${item.fat}g F</span>
                </div>
                <button onclick="removeItemFromLog(${index})" class="text-gray-300 hover:text-red-500 transition-colors p-2">
                    <i class="fa-solid fa-trash-can text-sm"></i>
                </button>
            </div>
        </div>
    `,
    )
    .join("");
} //

window.removeItemFromLog = function (index) {
  loggedItems.splice(index, 1);

  if (loggedItems.length === 0) {
    const listContainer = document.getElementById("logged-items-list");
    if (listContainer) {
      listContainer.innerHTML = `
              
            <div id="logged-items-list" class="space-y-2">
              <div class="text-center py-10 text-gray-500">
                <div class="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <i class="fa-solid fa-utensils text-3xl text-gray-300"></i>
                </div>
                <p class="text-xl font-bold text-gray-800 mb-1">No food logged today</p>
                <p class="text-sm text-gray-500 mb-6">
                  Start tracking your nutrition by logging meals or scanning products
                </p>

                <div class="flex items-center justify-center gap-3">
                  <button
                    class="nav-link flex items-center gap-2 px-6 py-2.5 bg-emerald-600 text-white rounded-lg font-semibold hover:bg-emerald-700 transition-all"
                    data-section="meals">
                    <i class="fa-solid fa-plus"></i>
                    <span>Browse Recipes</span>
                  </button>

                  <button
                    class="nav-link flex items-center gap-2 px-6 py-2.5 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-all"
                    data-section="scanner">
                    <i class="fa-solid fa-barcode"></i>
                    <span>Scan Product</span>
                  </button>
                </div>
              </div>
            </div>
          </div>`;
    }
  }
}; //

window.searchProducts = async function () {
  const query = document.getElementById("product-search-input").value;
  const productsGrid = document.getElementById("products-grid");
  const productsCount = document.getElementById("products-count");

  if (!query) return;

  productsGrid.innerHTML = `<div class="col-span-full text-center py-20 text-gray-400 animate-pulse">Searching for "${query}"...</div>`;

  const response = await fetch(
    `${API_BASE_URL}/products/search?q=${query}&page=1&limit=24`,
  );
  const data = await response.json();
  const products = data.results || [];

  productsCount.innerText = `Found ${products.length} products for "${query}"`;

  if (products.length > 0) {
    displayScannerProducts(products);
  } else {
    productsGrid.innerHTML = `<div class="col-span-full text-center py-20 text-gray-500">No products found.</div>`;
  }
}; //

document
  .getElementById("search-product-btn")
  ?.addEventListener("click", searchProducts);
document
  .getElementById("product-search-input")
  ?.addEventListener("keypress", (e) => {
    if (e.key === "Enter") searchProducts();
  });
