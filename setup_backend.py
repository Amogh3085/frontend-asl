"""
Setup script to download ASL model and repository files
"""
import os
import sys
import subprocess
import shutil
from pathlib import Path

def download_repository():
    """Clone the ASL repository"""
    repo_url = "https://github.com/anshkamkhalia/aslt.git"
    repo_dir = "asl_repo"
    
    if os.path.exists(repo_dir):
        print(f"Repository already exists at {repo_dir}")
        return repo_dir
    
    print(f"Cloning repository from {repo_url}...")
    try:
        subprocess.run(['git', 'clone', repo_url, repo_dir], check=True)
        print("Repository cloned successfully!")
        return repo_dir
    except subprocess.CalledProcessError as e:
        print(f"Error cloning repository: {e}")
        print("Please make sure git is installed and try again")
        return None
    except FileNotFoundError:
        print("Git not found. Please install git or manually download the repository")
        return None

def setup_model_files():
    """Copy model files to the correct location"""
    repo_dir = "asl_repo"
    model_dir = "asl_model"
    
    if not os.path.exists(repo_dir):
        print(f"Repository directory {repo_dir} not found")
        return False
    
    # Create model directory
    os.makedirs(model_dir, exist_ok=True)
    
    # Look for model files
    model_files = [
        'best_model.keras',
        'wlasl_best.keras',
        'best_model.h5',
        'best_model.keras'
    ]
    
    model_found = False
    for model_file in model_files:
        src_path = os.path.join(repo_dir, model_file)
        if os.path.exists(src_path):
            dst_path = os.path.join(model_dir, 'best_model.keras')
            print(f"Copying {model_file} to {dst_path}...")
            shutil.copy2(src_path, dst_path)
            model_found = True
            break
    
    if not model_found:
        print("Model file not found in repository")
        print("Please download the model manually from the repository")
        print("And place it in the 'asl_model' directory as 'best_model.keras'")
        return False
    
    return True

def main():
    print("Setting up ASL backend...")
    print("=" * 50)
    
    # Download repository
    repo_dir = download_repository()
    if repo_dir:
        # Setup model files
        if setup_model_files():
            print("\nSetup complete!")
            print("Model files are ready in 'asl_model' directory")
        else:
            print("\nSetup incomplete - model files need to be downloaded manually")
    else:
        print("\nSetup incomplete - repository not downloaded")
        print("Please manually download the repository and model files")

if __name__ == '__main__':
    main()

