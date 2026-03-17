import os

def fix_encoding(content):
    # Replacements for triple-encoded UTF-8 characters
    replacements = {
        'ÃƒÂ­': 'í',
        'ÃƒÂª': 'ê',
        'ÃƒÂ©': 'é',
        'ÃƒÂ¡': 'á',
        'ÃƒÂ£': 'ã',
        'ÃƒÂ§': 'ç',
        'ÃƒÂ³': 'ó',
        'ÃƒÂº': 'ú',
        'Ãƒâ€¡': 'Ç',
        'ÃƒÆ’': 'Ã',
        'ÃƒÂ': 'á',  # This is a bit risky but RÃƒÂ PIDA -> RÁPIDA fits
        'ÃÂ­': 'í',
        'ÃÂª': 'ê',
        'ÃÂ©': 'é',
        'ÃÂ¡': 'á',
        'ÃÂ£': 'ã',
        'ÃÂ§': 'ç',
        'ÃÂ³': 'ó',
        'ÃÂº': 'ú',
        'ÃÂ': 'á',
        'Ã­': 'í',
        'Ãª': 'ê',
        'Ã©': 'é',
        'Ã¡': 'á',
        'Ã£': 'ã',
        'Ã§': 'ç',
        'Ã³': 'ó',
        'Ãº': 'ú',
        'Ã ': 'á',
        'Ã\x8d': 'Í',
        'Ã\x87': 'Ç',
        'Ã\x83': 'Ã',
    }
    
    # Sort by length descending to avoid partial matches
    sorted_keys = sorted(replacements.keys(), key=len, reverse=True)
    
    new_content = content
    for key in sorted_keys:
        new_content = new_content.replace(key, replacements[key])
    
    return new_content

file_path = r'c:\Users\aliss\OneDrive\Área de Trabalho\sistema pqp antigravity\client\src\pages\Dashboard.tsx'

try:
    with open(file_path, 'r', encoding='utf8') as f:
        content = f.read()
    
    fixed_content = fix_encoding(content)
    
    # Second pass for remaining issues if any
    # Specifically for "NAVEGAÇÃO" which might be "NAVEGAÇÃ" + "O"
    fixed_content = fixed_content.replace('ÇÃ ', 'ÇÃO')
    fixed_content = fixed_content.replace('Ã¡', 'á')
    fixed_content = fixed_content.replace('Ã£', 'ã')
    fixed_content = fixed_content.replace('Ã§', 'ç')
    fixed_content = fixed_content.replace('Ã­', 'í')
    fixed_content = fixed_content.replace('Ã³', 'ó')
    fixed_content = fixed_content.replace('Ãº', 'ú')
    fixed_content = fixed_content.replace('Ãª', 'ê')
    fixed_content = fixed_content.replace('Ã©', 'é')
    
    # Fix the specific words from the screenshot
    fixed_content = fixed_content.replace('GestÃÂªo', 'Gestão')
    fixed_content = fixed_content.replace('ProduÃÂ§ÃÂªo', 'Produção')
    fixed_content = fixed_content.replace('MÃÂªBÂ¡quin', 'Máquina')
    fixed_content = fixed_content.replace('ConcluÃÂ­das', 'Concluídas')
    
    with open(file_path, 'w', encoding='utf8') as f:
        f.write(fixed_content)
    print("Sucesso: Arquivo corrigido.")
except Exception as e:
    print(f"Erro: {e}")
