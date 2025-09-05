// Constantes e variáveis globais
const BASE_URL = 'https://pokeapi.co/api/v2';
let currentPage = 1;
const PAGE_SIZE = 20;
let totalPokemon = 0;

// Elementos DOM
const pokemonContainer = document.getElementById('pokemon-container');
const prevButton = document.getElementById('prev-button');
const nextButton = document.getElementById('next-button');
const currentPageSpan = document.getElementById('current-page');
const searchInput = document.getElementById('search-input');
const searchButton = document.getElementById('search-button');
const modal = document.getElementById('pokemon-modal');
const closeModal = document.querySelector('.close');

// Inicialização
document.addEventListener('DOMContentLoaded', () => {
    fetchTotalPokemonCount();
    loadPokemonPage(currentPage);

    // Event listeners
    prevButton.addEventListener('click', loadPreviousPage);
    nextButton.addEventListener('click', loadNextPage);
    searchButton.addEventListener('click', searchPokemon);
    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            searchPokemon();
        }
    });
    closeModal.addEventListener('click', () => {
        modal.style.display = 'none';
    });
    window.addEventListener('click', (e) => {
        if (e.target == modal) {
            modal.style.display = 'none';
        }
    });
});

// Funções
async function fetchTotalPokemonCount() {
    try {
        const response = await fetch(`${BASE_URL}/pokemon-species`);
        const data = await response.json();
        totalPokemon = data.count;
    } catch (error) {
        console.error('Erro ao buscar o número total de Pokémon:', error);
        totalPokemon = 898; // Valor padrão se houver erro
    }
}

async function loadPokemonPage(page) {
    try {
        pokemonContainer.innerHTML = '<p class="loading">Carregando Pokémon...</p>';
        const offset = (page - 1) * PAGE_SIZE;
        const response = await fetch(`${BASE_URL}/pokemon?offset=${offset}&limit=${PAGE_SIZE}`);
        const data = await response.json();
        
        pokemonContainer.innerHTML = '';
        
        // Atualizar os controles de paginação
        updatePaginationControls(page);
        
        // Buscar dados detalhados de cada Pokémon
        data.results.forEach(pokemon => {
            fetchPokemonDetails(pokemon.url);
        });
    } catch (error) {
        console.error('Erro ao carregar a página de Pokémon:', error);
        pokemonContainer.innerHTML = '<p class="error">Erro ao carregar os Pokémon. Tente novamente mais tarde.</p>';
    }
}

function updatePaginationControls(page) {
    currentPage = page;
    currentPageSpan.textContent = `Página ${page}`;
    
    // Habilitar/desabilitar botões de navegação
    prevButton.disabled = page <= 1;
    nextButton.disabled = page >= Math.ceil(totalPokemon / PAGE_SIZE);
}

function loadNextPage() {
    if (currentPage < Math.ceil(totalPokemon / PAGE_SIZE)) {
        loadPokemonPage(currentPage + 1);
    }
}

function loadPreviousPage() {
    if (currentPage > 1) {
        loadPokemonPage(currentPage - 1);
    }
}

async function fetchPokemonDetails(url) {
    try {
        const response = await fetch(url);
        const pokemonData = await response.json();
        createPokemonCard(pokemonData);
    } catch (error) {
        console.error('Erro ao buscar detalhes do Pokémon:', error);
    }
}

function createPokemonCard(pokemon) {
    const pokemonCard = document.createElement('div');
    pokemonCard.className = 'pokemon-card';
    pokemonCard.onclick = () => showPokemonDetails(pokemon.id);
    
    // Imagem do Pokémon (usando a sprite oficial)
    const imageUrl = pokemon.sprites.other['official-artwork'].front_default || 
                    pokemon.sprites.front_default;
    
    // Criar os tipos do Pokémon
    const typesHTML = pokemon.types
        .map(type => `<span class="type-badge type-${type.type.name}">${type.type.name}</span>`)
        .join('');
    
    pokemonCard.innerHTML = `
        <p class="pokemon-id">#${pokemon.id.toString().padStart(3, '0')}</p>
        <h2 class="pokemon-name">${pokemon.name}</h2>
        <img class="pokemon-image" src="${imageUrl}" alt="${pokemon.name}">
        <div class="pokemon-types">
            ${typesHTML}
        </div>
    `;
    
    pokemonContainer.appendChild(pokemonCard);
}

async function showPokemonDetails(id) {
    try {
        // Buscar dados detalhados do Pokémon
        const response = await fetch(`${BASE_URL}/pokemon/${id}`);
        const pokemon = await response.json();
        
        // Buscar dados da espécie para descrição
        const speciesResponse = await fetch(`${BASE_URL}/pokemon-species/${id}`);
        const species = await speciesResponse.json();
        
        // Encontrar a descrição em português, se disponível
        let description = '';
        for (const entry of species.flavor_text_entries) {
            if (entry.language.name === 'pt-br' || entry.language.name === 'pt') {
                description = entry.flavor_text.replace(/\\f/g, ' ').replace(/\\n/g, ' ');
                break;
            } else if (entry.language.name === 'en') {
                // Fallback para inglês se não houver descrição em português
                description = entry.flavor_text.replace(/\\f/g, ' ').replace(/\\n/g, ' ');
            }
        }
        
        // Imagem do Pokémon (usando a arte oficial)
        const imageUrl = pokemon.sprites.other['official-artwork'].front_default || 
                        pokemon.sprites.front_default;
        
        // Criar HTML para os tipos
        const typesHTML = pokemon.types
            .map(type => `<span class="type-badge type-${type.type.name}">${type.type.name}</span>`)
            .join('');
        
        // Criar HTML para as estatísticas
        const statsHTML = pokemon.stats.map(stat => {
            // Calcular a largura da barra de estatísticas (max 100%)
            const percentage = Math.min(100, (stat.base_stat / 255) * 100);
            
            return `
                <div class="stat-bar">
                    <div class="stat-name">${stat.stat.name.replace('-', ' ')}</div>
                    <div class="stat-value">${stat.base_stat}</div>
                    <div class="stat-bar-outer">
                        <div class="stat-bar-inner" style="width: ${percentage}%"></div>
                    </div>
                </div>
            `;
        }).join('');
        
        // Montar o HTML dos detalhes do Pokémon
        const detailsHTML = `
            <div class="pokemon-details-container">
                <div class="pokemon-details-image">
                    <img src="${imageUrl}" alt="${pokemon.name}">
                    <p class="pokemon-id">#${pokemon.id.toString().padStart(3, '0')}</p>
                </div>
                <div class="pokemon-details-info">
                    <h2 class="pokemon-details-name">${pokemon.name}</h2>
                    <div class="pokemon-details-types">
                        ${typesHTML}
                    </div>
                    <p class="pokemon-description">${description || 'Descrição não disponível'}</p>
                    
                    <div class="pokemon-measurements">
                        <p>Altura: ${pokemon.height / 10} m</p>
                        <p>Peso: ${pokemon.weight / 10} kg</p>
                    </div>
                    
                    <div class="stats-container">
                        <h3>Estatísticas</h3>
                        ${statsHTML}
                    </div>
                </div>
            </div>
        `;
        
        // Atualizar o modal e exibi-lo
        document.getElementById('pokemon-details').innerHTML = detailsHTML;
        modal.style.display = 'block';
        
    } catch (error) {
        console.error('Erro ao mostrar detalhes do Pokémon:', error);
    }
}

async function searchPokemon() {
    const searchTerm = searchInput.value.trim().toLowerCase();
    
    if (!searchTerm) {
        return;
    }
    
    try {
        pokemonContainer.innerHTML = '<p class="loading">Buscando Pokémon...</p>';
        
        // Tentar buscar por ID ou nome
        try {
            const response = await fetch(`${BASE_URL}/pokemon/${searchTerm}`);
            const pokemon = await response.json();
            
            pokemonContainer.innerHTML = '';
            createPokemonCard(pokemon);
            
            // Desabilitar paginação durante a busca
            currentPageSpan.textContent = 'Resultados da busca';
            prevButton.disabled = true;
            nextButton.disabled = true;
        } catch (error) {
            pokemonContainer.innerHTML = '<p class="error">Pokémon não encontrado. Verifique o nome ou número e tente novamente.</p>';
        }
        
    } catch (error) {
        console.error('Erro ao buscar Pokémon:', error);
        pokemonContainer.innerHTML = '<p class="error">Erro ao buscar Pokémon. Tente novamente mais tarde.</p>';
    }
}

// Função para limpar a busca e voltar à visualização normal
function clearSearch() {
    searchInput.value = '';
    loadPokemonPage(1);
}
